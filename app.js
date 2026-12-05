'use strict';

const data = window.VETPREP;
const byId = id => document.getElementById(id);
const panel = byId('panel');
const keys = { legacy: 'vetprep', current: 'vetprep-autumn-4' };
const DAY = 86400000;
const blank = () => ({version: 4, items: {}, activities: {}, attempts: {}, exams: {}});
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const integer = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const number = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
const knownActivities = new Set([...data.math, ...data.cases, ...data.sheets].map(x => x.id));
const cardIds = new Set(data.cards);
const domainLabel = Object.fromEntries(data.domains.map(([key, name]) => [key, name]));
const MAX_TIME = 8640000000000000;
let state = blank();
let activeView = 'flash';
let selectedTopic = 'All';
let deck = [];
let position = 0;
let studyMode = 'flash';
let backupText = '';
let timer;
let activeForm;
let storageWarning = '';

function make(tag, content, className) {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function button(label, callback, className) {
  const node = make('button', label, className);
  node.type = 'button';
  node.addEventListener('click', callback);
  return node;
}

function group(...nodes) {
  const row = make('div', undefined, 'actions');
  row.append(...nodes);
  return row;
}

function link(label, href) {
  const node = make('a', label);
  node.href = href;
  node.target = '_blank';
  node.rel = 'noopener';
  return node;
}

function sourceLinks(ids) {
  const row = make('div', undefined, 'sources');
  for (const id of ids || []) row.append(link(...data.sources[id]));
  return row;
}

function begin(title, description) {
  panel.replaceChildren(make('h2', title));
  if (description) panel.append(make('p', description));
}

function selection(label, pairs, value, change) {
  const holder = make('label', label + ' ');
  const select = make('select');
  for (const [id, text] of pairs) {
    const option = make('option', text);
    option.value = id;
    select.append(option);
  }
  select.value = value;
  select.addEventListener('change', () => change(select.value));
  holder.append(select);
  return holder;
}

function storageNotice(message) {
  storageWarning = message;
  byId('storage-warning').hidden = !message;
  byId('storage-warning').textContent = message;
}

function validateLegacy(value) {
  if (!object(value)) throw new Error('Expected a VetPrep progress object.');
  const items = {};
  for (const [id, entry] of Object.entries(value)) {
    if (!/^\d+$/.test(id) || String(Number(id)) !== id || !own(data.items, id) ||
        !object(entry) || typeof entry.ok !== 'boolean') {
      throw new Error('The legacy backup contains an unrecognized question or result.');
    }
    items[id] = {ok: entry.ok, last: 0, due: 0, streak: 0, seen: 1};
  }
  return items;
}

function readSession(value, form, completed) {
  if (!object(value) || !Array.isArray(value.answers) || value.answers.length !== 170 ||
      !Array.isArray(value.flags) || value.flags.length !== 170 ||
      !value.answers.every(x => x === null || integer(x, 0, 3)) ||
      !value.flags.every(x => typeof x === 'boolean') || !integer(value.pos, 0, 169) ||
      !number(value.started, 0, MAX_TIME) || !number(value.updated, value.started, MAX_TIME) ||
      !(value.deadline === null || number(value.deadline, value.started, MAX_TIME))) {
    throw new Error('The backup has an invalid practice exam.');
  }
  const clean = {answers: [...value.answers], flags: [...value.flags], pos:value.pos,
    started:value.started, updated:value.updated, deadline:value.deadline};
  if (completed) {
    if (!number(value.finished, value.started, MAX_TIME)) throw new Error('The backup has an invalid exam result.');
    clean.finished = value.finished;
    clean.form = form;
  }
  return clean;
}

function validate(value) {
  if (!object(value)) throw new Error('Expected a VetPrep backup file.');
  const clean = blank();
  if (!own(value, 'version')) {
    clean.items = validateLegacy(value);
    return clean;
  }
  if (value.version !== 4 || !object(value.items) || !object(value.activities) ||
      !object(value.attempts) || !object(value.exams)) throw new Error('Unsupported backup format.');
  for (const [id, v] of Object.entries(value.items)) {
    if (!own(data.items, id) || !object(v) || typeof v.ok !== 'boolean' ||
        !number(v.last, 0, MAX_TIME) || !number(v.due, 0, MAX_TIME) ||
        !integer(v.streak, 0, 6) || !integer(v.seen, 1, Number.MAX_SAFE_INTEGER)) {
      throw new Error('The backup has an invalid study record.');
    }
    clean.items[id] = {ok:v.ok, last:v.last, due:v.due, streak:v.streak, seen:v.seen};
  }
  for (const [id, v] of Object.entries(value.activities)) {
    if (!knownActivities.has(id) || !number(v, 0, MAX_TIME)) throw new Error('Invalid activity record.');
    clean.activities[id] = v;
  }
  for (const [form, v] of Object.entries(value.exams)) {
    if (!['0','1','2'].includes(form)) throw new Error('Invalid exam form.');
    clean.exams[form] = readSession(v, Number(form), false);
  }
  for (const [id, v] of Object.entries(value.attempts)) {
    if (!object(v) || !integer(v.form, 0, 2) || !/^\d+-[0-2]-\d+$/.test(id)) throw new Error('Invalid attempt ID.');
    clean.attempts[id] = readSession(v, v.form, true);
  }
  return clean;
}

function merge(left, right) {
  const result = blank();
  for (const [key, time] of [['items','last'], ['exams','updated'], ['attempts','finished']]) {
    result[key] = {...left[key]};
    for (const [id, item] of Object.entries(right[key])) {
      if (!own(result[key], id) || result[key][id][time] <= item[time]) result[key][id] = item;
    }
  }
  result.activities = {...left.activities};
  for (const [id, time] of Object.entries(right.activities)) {
    result.activities[id] = Math.max(result.activities[id] || 0, time);
  }
  for (const [id, session] of Object.entries(result.exams)) {
    const completed = Object.values(result.attempts).some(a => a.form === Number(id) && a.started === session.started);
    if (completed) delete result.exams[id];
  }
  return result;
}

function initStorage() {
  try {
    const old = JSON.parse(localStorage.getItem(keys.legacy) || '{}');
    state.items = validateLegacy(old);
  } catch {
    storageNotice('The original browser progress could not be read. You can import a VetPrep backup.');
  }
  try {
    const current = localStorage.getItem(keys.current);
    if (current) state = merge(state, validate(JSON.parse(current)));
  } catch {
    storageNotice('Saved progress could not be read in this browser. Export a backup before leaving this page.');
  }
}

function persist() {
  try {
    const saved = localStorage.getItem(keys.current);
    if (saved) {
      try { state = merge(validate(JSON.parse(saved)), state); }
      catch { /* A valid in-memory session can still be saved after a local record is damaged. */ }
    }
    localStorage.setItem(keys.current, JSON.stringify(state));
    if (storageWarning) storageNotice('');
  } catch {
    storageNotice('Browser storage is unavailable. Progress is in memory. Export a backup before closing.');
  }
  stats();
}

function record(id, ok, schedule) {
  const old = state.items[id];
  const now = Date.now();
  const intervals = [0, 1, 3, 7, 14, 30, 60];
  const streak = schedule ? (ok ? Math.min((old?.streak || 0) + 1, 6) : 0) : (ok ? (old?.streak || 0) : 0);
  const due = schedule ? now + (ok ? intervals[streak] * DAY : 600000)
    : (ok ? (old?.due || now) : now);
  state.items[id] = {ok, streak, due, last: now, seen: (old?.seen || 0) + 1};
}

function stats() {
  const reviewed = data.cards.filter(id => own(state.items, id)).length;
  const due = data.cards.filter(id => !state.items[id] || state.items[id].due <= Date.now()).length;
  const missed = Object.values(state.items).filter(item => !item.ok).length;
  const statsNode = byId('stats');
  statsNode.replaceChildren();
  for (const [num, label] of [[reviewed + ' / 600','cards studied'],[due,'new or due'],[missed,'missed']]) {
    const span = make('span');
    span.append(make('b', num), ' ' + label);
    statsNode.append(span);
  }
}

function focusPanel() {
  panel.focus({preventScroll:true});
  if (window.matchMedia('(max-width: 670px)').matches) panel.scrollIntoView({block:'nearest'});
}

function openView(view, focus = true) {
  clearInterval(timer);
  activeView = view;
  for (const entry of document.querySelectorAll('nav button')) {
    if (entry.dataset.view === view) entry.setAttribute('aria-current','true');
    else entry.removeAttribute('aria-current');
  }
  const render = {flash:renderFlash, quiz:renderQuiz, review:renderReview, exams:renderExams,
    math:renderMath, cases:renderCases, guide:renderGuide, anatomy:renderAnatomy,
    progress:renderProgress, sources:renderSources};
  render[view]();
  if (focus) focusPanel();
}

const topicPairs = [['All','All subjects'], ['VTNE','VTNE only'],
  ...data.domains.map(([id,name]) => [id,name]), ['Wisconsin','Wisconsin certification']];
function inTopic(id) {
  const topic = data.items[id].topic;
  return selectedTopic === 'All' || selectedTopic === topic ||
    (selectedTopic === 'VTNE' && topic !== 'Wisconsin' && topic !== 'Math');
}

function toolbar() {
  const row = make('div', undefined, 'toolbar');
  row.append(selection('Subject', topicPairs, selectedTopic, v => {
    selectedTopic = v;
    openView(activeView, false);
    panel.querySelector('select')?.focus();
  }));
  return row;
}

function studiedOrder(ids) {
  return ids.sort((a,b) => {
    const left = state.items[a];
    const right = state.items[b];
    const priority = s => s ? (s.ok ? 1 : 0) : 2;
    return priority(left) - priority(right) || (left?.due || 0) - (right?.due || 0);
  });
}

function mix(ids) {
  const pool = [...ids];
  for (let end = pool.length - 1; end > 0; end--) {
    const pick = Math.floor(Math.random() * (end + 1));
    [pool[end], pool[pick]] = [pool[pick], pool[end]];
  }
  return pool;
}

function startStudy(mode, ids) {
  studyMode = mode;
  deck = ids;
  position = 0;
  showStudy();
  focusPanel();
}

function renderFlash() {
  begin('Flashcards', '500 VTNE cards and 100 Wisconsin certification cards. Recall an answer before revealing it.');
  panel.append(toolbar());
  const all = data.cards.filter(inTopic);
  const due = all.filter(id => !state.items[id] || state.items[id].due <= Date.now());
  const buttons = group(
    button('Study new & due (' + due.length + ')', () => startStudy('flash', studiedOrder(due)), 'primary'),
    button('Browse all (' + all.length + ')', () => startStudy('flash', [...all]))
  );
  buttons.children[0].disabled = !due.length;
  buttons.children[1].disabled = !all.length;
  panel.append(buttons, make('p','Cards you recall return after 1, 3, 7, 14, 30 and 60 days. “Study again” resets the interval and adds the card to missed review.', 'caption'));
}

function renderQuiz() {
  if (selectedTopic === 'Wisconsin') selectedTopic = 'All';
  const choices = [['All','All VTNE domains'], ...data.domains.map(([id,name]) => [id,name])];
  if (selectedTopic === 'VTNE') selectedTopic = 'All';
  begin('Quiz', 'Use the VTNE bank for immediate feedback and explanations. The timed practice forms are in Practice exams.');
  panel.append(selection('Subject', choices, selectedTopic, v => {
    selectedTopic = v;
    renderQuiz();
    panel.querySelector('select').focus();
  }));
  const pool = data.forms.flat().filter(inTopic);
  panel.append(group(button('Start up to 30 questions', () => startStudy('quiz', mix(pool).slice(0,30)), 'primary')));
}

function renderReview() {
  begin('Review mistakes', 'Revisit missed quiz and exam questions, cards marked “Study again,” and missed questions from your earlier VetPrep versions.');
  const row = toolbar();
  row.firstChild.lastChild.append(new Option('Version 3 math archive','Math'));
  row.firstChild.lastChild.value = selectedTopic;
  panel.append(row);
  const ids = Object.keys(state.items).filter(id => !state.items[id].ok && inTopic(id));
  if (ids.length) {
    panel.append(group(button('Review ' + ids.length + ' missed items', () => startStudy('review', studiedOrder(ids)), 'primary')));
  } else panel.append(make('p', 'No missed items for this subject.'));
}

function currentStudyAdvance() {
  position++;
  showStudy();
  focusPanel();
}

function progressLine(label, value, max) {
  const progress = make('progress');
  progress.max = max;
  progress.value = value;
  progress.setAttribute('aria-label', label);
  return progress;
}

function choiceList(item, press, selected = null) {
  const list = make('div', undefined, 'options');
  item.options.forEach(([option], index) => {
    const b = button(option, () => press(index, list), 'option');
    if (selected !== null) b.setAttribute('aria-pressed', String(index === selected));
    list.append(b);
  });
  return list;
}

function explain(item, selected) {
  const correct = item.options.findIndex(([text]) => text === item.a);
  const result = make('div', undefined, 'feedback ' + (correct === selected ? 'good' : 'bad'));
  result.append(make('h3', selected === null ? 'Unanswered' : selected === correct ? 'Correct' : 'Incorrect'));
  const list = make('ul');
  item.options.forEach(([text, why], i) => {
    const li = make('li');
    li.append(make('strong', (i === correct ? 'Correct · ' : i === selected ? 'Your choice · ' : '') + text), ' — ' + why);
    list.append(li);
  });
  result.append(list, sourceLinks(item.sources));
  return result;
}

function showStudy() {
  if (position >= deck.length) {
    begin('Session complete', deck.length + (deck.length === 1 ? ' item studied.' : ' items studied.'));
    panel.append(group(button('Back to ' + (activeView === 'flash' ? 'flashcards' : activeView === 'quiz' ? 'quiz' : 'review'), () => openView(activeView),'primary')));
    return;
  }
  const id = deck[position];
  const item = data.items[id];
  panel.replaceChildren(make('p', (domainLabel[item.topic] || item.topic) + ' · ' + (position + 1) + ' of ' + deck.length,'progress-text'),
    progressLine('Study session progress', position + 1, deck.length), make('h2',item.q,'question'));
  if (studyMode === 'flash' || !item.options) {
    const reveal = button('Reveal answer', () => {
      const answer = make('div',undefined,'answer');
      answer.append(make('h3',item.a),make('p',item.why),sourceLinks(item.sources || data.refs[item.topic]));
      const actions = group(
        button('Study again', () => { record(id,false,true); persist(); currentStudyAdvance(); }),
        button('I knew it', () => { record(id,true,true); persist(); currentStudyAdvance(); }, 'primary')
      );
      reveal.replaceWith(answer, actions);
      actions.firstChild.focus();
    }, 'primary');
    panel.append(group(reveal, button('Skip', currentStudyAdvance)));
  } else {
    panel.append(choiceList(item, (index, list) => {
      const isCorrect = item.options[index][0] === item.a;
      for (const [i,b] of [...list.children].entries()) {
        b.disabled = true;
        if (item.options[i][0] === item.a) b.classList.add('good');
        else if (i === index) b.classList.add('bad');
      }
      record(id,isCorrect,false);
      persist();
      panel.append(explain(item,index));
      const next = button('Next question',currentStudyAdvance,'primary');
      panel.append(group(next));
      next.focus();
    }));
  }
}

function newExam(form, timed) {
  const now = Date.now();
  state.exams[form] = {answers:Array(170).fill(null),flags:Array(170).fill(false),pos:0,
    started:now, updated:now, deadline:timed ? now + 180 * 60000 : null};
  persist();
  runExam(form);
}

function scoreAttempt(item) {
  return item.answers.reduce((count, index, pos) => count +
    Number(index !== null && data.items[data.forms[item.form][pos]].options[index][0] ===
      data.items[data.forms[item.form][pos]].a), 0);
}

function renderExams() {
  clearInterval(timer);
  begin('Practice exams', 'Three fixed forms of 170 original practice items. Choose a three-hour simulation or an untimed session. Answers and flags save as you go.');
  const grid = make('div',undefined,'card-grid');
  data.forms.forEach((form, index) => {
    const tile = make('article',undefined,'tile');
    tile.append(make('h3','Form ' + 'ABC'[index]));
    const current = state.exams[index];
    if (current) {
      const expired = current.deadline !== null && current.deadline <= Date.now();
      tile.append(make('p',current.answers.filter(x => x !== null).length + ' / 170 answered' + (expired ? ' · time elapsed' : '')),
        button(expired ? 'View expired attempt' : 'Resume form ' + 'ABC'[index], () => runExam(index),'primary'));
    } else {
      tile.append(make('p','170 questions · 10 domains'),
        group(button('Start timed ' + 'ABC'[index], () => newExam(index,true),'primary'),
          button('Start untimed ' + 'ABC'[index], () => newExam(index,false))));
    }
    grid.append(tile);
  });
  panel.append(grid, make('p','All 170 items count toward the practice percentage. The official VTNE has 150 scored and 20 unscored pilot questions, and reports a scaled score.'));
  const blueprint = make('details');
  blueprint.append(make('summary','Content blueprint and practice weights'),
    table(['AAVSB domain','Official scored','Per practice form'], data.domains.map(([,name,official,count]) => [name,official,count])),
    sourceLinks(['aavsb']));
  panel.append(blueprint);
  const attempts = Object.values(state.attempts).sort((a,b) => b.finished - a.finished);
  if (attempts.length) {
    panel.append(make('h3','Completed attempts'));
    for (const a of attempts) panel.append(group(button('Form ' + 'ABC'[a.form] + ' · ' +
      scoreAttempt(a) + '/170 · ' + new Date(a.finished).toLocaleString(), () => showResults(a))));
  }
}

function updateExamClock() {
  const exam = state.exams[activeForm];
  if (!exam) return;
  if (exam.deadline === null) return;
  const seconds = Math.max(0, Math.ceil((exam.deadline - Date.now()) / 1000));
  if (!seconds) {
    finishExam(activeForm);
    return;
  }
  const parts = [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60];
  const clock = byId('clock');
  if (clock) clock.textContent = parts.map(n => String(n).padStart(2,'0')).join(':');
}

function changeExam(form, action, rerender = true) {
  const exam = state.exams[form];
  if (!exam) return;
  if (exam.deadline !== null && exam.deadline <= Date.now()) {
    finishExam(form);
    return;
  }
  action(exam);
  exam.updated = Date.now();
  persist();
  if (rerender) runExam(form);
}

function runExam(form) {
  clearInterval(timer);
  activeForm = form;
  const session = state.exams[form];
  if (!session) { renderExams(); return; }
  if (session.deadline !== null && session.deadline <= Date.now()) { finishExam(form); return; }
  const item = data.items[data.forms[form][session.pos]];
  const answered = session.answers.filter(x => x !== null).length;
  panel.replaceChildren();
  const heading = make('div',undefined,'panel-header');
  const clock = make('span',session.deadline === null ? 'Untimed' : '', 'clock');
  clock.id = 'clock';
  clock.setAttribute('role','timer');
  clock.setAttribute('aria-label','Exam time remaining');
  heading.append(make('h2','Form ' + 'ABC'[form]),clock);
  panel.append(heading, make('p','Question ' + (session.pos + 1) + ' of 170 · ' + answered + ' answered','progress-text'),
    progressLine('Questions answered',answered,170), make('h3',item.q,'question'));
  const selected = session.answers[session.pos];
  const choices = choiceList(item, (index, list) => {
    changeExam(form, exam => { exam.answers[exam.pos] = index; }, false);
    for (const [i,b] of [...list.children].entries()) b.setAttribute('aria-pressed',String(i === index));
    if (state.exams[form]) {
      panel.querySelector('.progress-text').textContent = 'Question ' + (session.pos + 1) +
        ' of 170 · ' + session.answers.filter(x => x !== null).length + ' answered';
      panel.querySelector('progress').value = session.answers.filter(x => x !== null).length;
      const jump = panel.querySelectorAll('.index-grid button')[session.pos];
      jump.classList.add('answered');
      jump.setAttribute('aria-label','Question ' + (session.pos + 1) + ', answered' +
        (session.flags[session.pos] ? ', flagged' : ''));
      byId('clear-exam-choice').disabled = false;
    }
  },selected === null ? -1 : selected);
  panel.append(choices);
  const step = n => {
    changeExam(form, exam => { exam.pos = n; });
    focusPanel();
  };
  const prev = button('Previous', () => step(session.pos - 1));
  prev.disabled = session.pos === 0;
  const next = button('Next', () => step(session.pos + 1), 'primary');
  next.disabled = session.pos === 169;
  const clear = button('Clear answer', () => {
    changeExam(form, exam => { exam.answers[exam.pos] = null; });
    byId('clear-exam-choice')?.focus();
  });
  clear.id = 'clear-exam-choice';
  clear.disabled = selected === null;
  const flag = button(session.flags[session.pos] ? 'Remove flag' : 'Flag for review', () => {
    changeExam(form, exam => { exam.flags[exam.pos] = !exam.flags[exam.pos]; });
    byId('flag-exam-question')?.focus();
  });
  flag.id = 'flag-exam-question';
  panel.append(group(prev,next,flag,clear));
  const navigator = make('details');
  navigator.append(make('summary','Question navigator'));
  const wrap = make('div',undefined,'index-grid');
  session.answers.forEach((answer, i) => {
    const jump = button(String(i + 1), () => step(i));
    jump.setAttribute('aria-label','Question ' + (i + 1) + (answer === null ? ', unanswered' : ', answered') +
      (session.flags[i] ? ', flagged' : ''));
    if (i === session.pos) jump.setAttribute('aria-current','step');
    if (answer !== null) jump.classList.add('answered');
    if (session.flags[i]) jump.classList.add('flagged');
    wrap.append(jump);
  });
  navigator.append(wrap);
  panel.append(group(button('Save & return to forms',renderExams),
    button('Submit exam', () => {
      const remaining = state.exams[form]?.answers.filter(x => x === null).length || 0;
      if (window.confirm('Submit this form for scoring? ' + remaining + ' unanswered.')) finishExam(form);
    })), navigator);
  updateExamClock();
  if (session.deadline !== null && state.exams[form]) timer = setInterval(updateExamClock,1000);
}

function finishExam(form) {
  clearInterval(timer);
  const session = state.exams[form];
  if (!session) return;
  const finished = Date.now();
  const attempt = {...session, form, finished};
  state.attempts[session.started + '-' + form + '-' + finished] = attempt;
  delete state.exams[form];
  data.forms[form].forEach((id,i) => {
    const index = session.answers[i];
    if (index !== null) record(id,data.items[id].options[index][0] === data.items[id].a,false);
  });
  persist();
  showResults(attempt);
  focusPanel();
}

function table(headings, rows) {
  const wrapper = make('div',undefined,'table-wrap');
  const t = make('table');
  const head = make('thead');
  const hr = make('tr');
  headings.forEach(x => { const th = make('th',x); th.scope = 'col'; hr.append(th); });
  head.append(hr);
  const body = make('tbody');
  for (const cells of rows) {
    const tr = make('tr');
    cells.forEach(x => tr.append(make('td',String(x))));
    body.append(tr);
  }
  t.append(head,body);
  wrapper.append(t);
  return wrapper;
}

function showResults(attempt) {
  const ids = data.forms[attempt.form];
  const score = scoreAttempt(attempt);
  const statsByTopic = Object.fromEntries(data.domains.map(([id]) => [id,[0,0]]));
  const correct = (item,index) => index !== null && item.options[index][0] === item.a;
  ids.forEach((id,i) => {
    const item = data.items[id];
    statsByTopic[item.topic][1]++;
    if (correct(item,attempt.answers[i])) statsByTopic[item.topic][0]++;
  });
  begin('Form ' + 'ABC'[attempt.form] + ' results',
    score + ' / 170 correct · ' + (100 * score / 170).toFixed(1) + '% · ' +
    attempt.answers.filter(x => x === null).length + ' unanswered');
  panel.append(table(['Domain','Correct','Questions'],data.domains.map(([id,label]) => [label,...statsByTopic[id]])),
    group(button('Back to forms', renderExams)));
  const filter = make('div',undefined,'toolbar');
  const list = make('div');
  const renderList = show => {
    list.replaceChildren();
    ids.forEach((id,i) => {
      const item = data.items[id];
      const chosen = attempt.answers[i];
      const ok = correct(item,chosen);
      if (show === 'missed' && ok) return;
      const d = make('details');
      d.append(make('summary',(i + 1) + '. ' + item.q + (ok ? ' ✓' : '')),
        explain(item, chosen));
      list.append(d);
    });
    if (!list.children.length) list.append(make('p','No questions match this filter.'));
  };
  filter.append(selection('Review',['missed','all'].map(x => [x,x === 'all' ? 'All questions' : 'Incorrect and unanswered']),'missed',renderList));
  renderList('missed');
  panel.append(filter,list);
}

function activity(id) {
  state.activities[id] = Date.now();
  persist();
}

function searchable(label, description, records, renderer) {
  begin(label,description);
  const search = make('input');
  search.type = 'search';
  search.placeholder = 'Filter by title or topic';
  const holder = make('label','Filter ');
  holder.append(search);
  const list = make('div');
  const filter = () => {
    const q = search.value.trim().toLowerCase();
    list.replaceChildren(...records.filter(r => (r.title + ' ' + (r.topic || '') + ' ' + (r.q || '') + ' ' +
      (domainLabel[r.topic] || '')).toLowerCase().includes(q)).map(renderer));
    if (!list.children.length) list.append(make('p','No results for this filter.'));
  };
  search.addEventListener('input',filter);
  const bar = make('div',undefined,'toolbar');
  bar.append(holder);
  panel.append(bar,list);
  filter();
}

function details(title, ...children) {
  const box = make('details');
  const content = make('div');
  content.append(...children);
  box.append(make('summary',title),content);
  return box;
}

function renderMath() {
  searchable('Medical mathematics','50 worked exercises. Enter the number in the requested unit, then check your work.',data.math,(x) => {
    const input = make('input',undefined,'math-answer');
    input.type = 'text';
    input.inputMode = 'decimal';
    const label = make('label','Answer in ' + x.unit + ' ');
    label.append(input);
    const feedback = make('p');
    feedback.setAttribute('role','status');
    const work = make('div',undefined,'answer');
    work.hidden = true;
    work.append(make('h3',x.answer),make('p',x.why),make('p',x.work));
    const form = make('form');
    const submit = button('Check answer',() => {});
    submit.type = 'submit';
    form.append(label,group(submit,button('Show worked solution',() => {
      work.hidden = false;
      activity(x.id);
    })),feedback,work);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const raw = input.value.trim().replace(/(\d),(?=\d{3}(?:[,.]|$))/g,'$1').replace(',','.');
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)) {
        feedback.textContent = 'Enter a number without units.';
        return;
      }
      const ok = Math.abs(Number(raw) - x.value) <= 0.000001;
      feedback.textContent = ok ? 'Correct.' : 'Check the setup and units, then try again or reveal the solution.';
      if (ok) { work.hidden = false; activity(x.id); }
    });
    return details(x.id.slice(-2) + ' · ' + x.title,make('p',x.q),form);
  });
}

function renderCases() {
  searchable('Clinical cases','Work through 30 simulated patient presentations and compare your plan with the discussion.',data.cases,x => {
    const answer = make('div',undefined,'answer');
    answer.hidden = true;
    answer.append(make('h3','Discussion'),make('p',x.answer),make('p',x.why),sourceLinks(data.refs[x.topic]));
    return details(x.title,make('p',domainLabel[x.topic] || x.topic,'eyebrow'),make('p',x.presentation),
      make('p',x.prompt),button('Reveal discussion',() => { answer.hidden = false; activity(x.id); }),answer);
  });
}

function renderGuide() {
  searchable('Quick reference','Fifteen reference sheets organized by task and topic.',data.sheets,x => {
    const content = [];
    for (const [label, text] of x.blocks) content.push(make('h3',label),make('p',text));
    const sheet = details(x.title,...content,sourceLinks(data.refs[x.topic]));
    sheet.addEventListener('toggle',() => { if (sheet.open) activity(x.id); });
    return sheet;
  });
}

function renderAnatomy() {
  window.showVetAnatomy(panel, make, button, selection, sourceLinks);
}

function renderProgress() {
  if (selectedTopic === 'Math') selectedTopic = 'All';
  begin('Progress & backup','Progress is saved in this browser. An exported backup can be restored on another device.');
  const rows = [...data.domains.map(([key,label]) => [key,label]),['Wisconsin','Wisconsin certification']]
    .map(([key,label]) => {
      const ids = data.cards.filter(id => data.items[id].topic === key);
      return [label,ids.filter(id => own(state.items,id)).length,ids.filter(id => state.items[id]?.ok).length,ids.length];
    });
  panel.append(table(['Subject','Studied','Last recalled correctly','Cards'],rows));
  panel.append(make('p', data.math.filter(x => own(state.activities,x.id)).length + '/50 math solutions viewed · ' +
    data.cases.filter(x => own(state.activities,x.id)).length + '/30 case discussions viewed · ' +
    data.sheets.filter(x => own(state.activities,x.id)).length + '/15 sheets opened.'));
  panel.append(make('h3','Export or restore'));
  const area = make('textarea');
  area.value = backupText;
  const areaLabel = make('label','Backup JSON');
  areaLabel.append(area);
  area.addEventListener('input', () => { backupText = area.value; });
  const status = make('p');
  status.setAttribute('role','status');
  const file = make('input');
  file.type = 'file';
  file.accept = '.json,application/json,text/plain';
  const importLabel = make('label','Load a backup file ');
  importLabel.append(file);
  const exportText = () => {
    backupText = JSON.stringify(state,null,2);
    area.value = backupText;
    area.focus();
    area.select();
  };
  file.addEventListener('change',async () => {
    if (!file.files.length) return;
    try {
      const value = await file.files[0].text();
      validate(JSON.parse(value));
      area.value = backupText = value;
      status.textContent = 'Backup loaded. Select Restore to merge it with this browser’s progress.';
    } catch (error) { status.textContent = error.message || 'This backup could not be opened.'; }
  });
  const download = button('Download backup',() => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)], {type:'application/json'}));
    const a = make('a');
    a.href = url;
    a.download = 'VetPrep-progress.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url),60000);
  },'primary');
  const restore = button('Restore and merge',() => {
    try {
      state = merge(state,validate(JSON.parse(area.value)));
      persist();
      renderProgress();
      panel.querySelector('[role=status]').textContent = 'Progress restored and merged.';
    } catch (error) { status.textContent = error.message || 'Invalid backup.'; }
  });
  panel.append(group(download,button('Show backup text',exportText)),make('p'),importLabel,
    make('p','Paste or load a backup below. Restore merges it with this device and uses the newer dated record for each question. Original-format VetPrep backups are supported.'),
    areaLabel,group(restore),status);
  const archive = Object.keys(data.items).filter(id => /^\d+$/.test(id) && !cardIds.has(id) && !data.forms.some(f => f.includes(id)));
  panel.append(details('Version 3 archive',make('p','Retained for access to original progress. The archive is outside the 600-card target.'),
    button('Browse archived questions', () => startStudy('flash',archive))));
}

function renderSources() {
  begin('Sources','Authoritative references used for this edition. Use the Wisconsin VEB and the operative statute or rule for current credential requirements.');
  const list = make('ul');
  Object.values(data.sources).forEach(source => { const li = make('li'); li.append(link(...source)); list.append(li); });
  panel.append(list,make('p','Source review conducted December 2026. Clinical items and practice-form scoring have not received independent veterinary or psychometric review.'));
}

for (const b of document.querySelectorAll('nav button')) {
  b.addEventListener('click',() => {
    if (b.dataset.view !== 'review' && selectedTopic === 'Math') selectedTopic = 'All';
    openView(b.dataset.view);
  });
}
window.addEventListener('storage', event => {
  if (event.key !== keys.current || !event.newValue) return;
  try { state = merge(state,validate(JSON.parse(event.newValue))); stats(); } catch { /* Keep valid local state. */ }
});
document.addEventListener('visibilitychange',() => {
  if (!document.hidden && byId('clock')) updateExamClock();
});

initStorage();
stats();
openView('flash',false);

const offline = byId('offline');
if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
  const refreshOfflineStatus = async () => {
    try {
      const pdf = await caches.match(new URL('study.pdf',location.href),{cacheName:'vetprep-autumn-v4'});
      if (pdf && navigator.serviceWorker.controller) offline.textContent = 'Offline study ready';
    } catch {
      offline.textContent = 'Offline setup unavailable in this browser';
    }
  };
  navigator.serviceWorker.addEventListener('controllerchange',refreshOfflineStatus);
  navigator.serviceWorker.register('sw.js').then(registration => {
    navigator.serviceWorker.ready.then(refreshOfflineStatus);
    if (navigator.serviceWorker.controller) refreshOfflineStatus();
    setTimeout(async () => {
      if (registration.active || registration.installing || !navigator.onLine) return;
      try { await registration.update(); }
      catch { offline.textContent = 'Offline setup unavailable in this browser'; }
    },3000);
  }).catch(() => { offline.textContent = 'Offline setup unavailable in this browser'; });
} else offline.textContent = 'Offline installation requires HTTPS or localhost';
