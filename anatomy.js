'use strict';

// Original teaching schematics. The number labels are paired with keyboard-accessible buttons.
const anatomySystems = [
  {
    title:'Cardiovascular · mammalian heart',
    caption:'Trace blood from systemic veins through the heart and pulmonary circulation, back to the aorta.',
    art:`<path d="M95 58v72m55 9v-31q0-60 80-60m79 28v75m38 18v-72q-1-57-60-57" fill="none" stroke="#637b9f" stroke-width="19" stroke-linecap="round"/>
      <path d="M377 54q-37 4-46 55m-32 70V90q0-38-29-38" fill="none" stroke="#b95e4e" stroke-width="18" stroke-linecap="round"/>
      <path d="M211 44q-27 7-43 31M316 50q27 9 34 31" fill="none" stroke="#35493e" stroke-width="3" stroke-dasharray="4 6"/>
      <path d="M231 151c-25-43-111-64-142-13-34 58 36 137 142 185z" fill="#8296ba" stroke="#546986" stroke-width="3"/>
      <path d="M232 148c25-43 111-64 141-13 35 58-24 144-141 188z" fill="#d79482" stroke="#a65243" stroke-width="3"/>
      <path d="M86 192q59-38 146-4m0 0q85-34 145 4" fill="none" stroke="#fcf6ed" stroke-width="5"/>
      <path d="M231 174v145" stroke="#f7e7df" stroke-width="5"/>
      <text x="26" y="27" fill="#526455" font-family="sans-serif" font-size="14">Mammalian heart · simplified frontal view</text>`,
    parts:[
      [95,73,'Systemic venous return','The cranial and caudal vena cava carry systemic venous blood to the right atrium.'],
      [123,150,'Right atrium','Receives venous return and directs it through the tricuspid valve to the right ventricle.'],
      [174,237,'Right ventricle','Ejects blood through the pulmonary valve into the pulmonary trunk, then to the lungs.'],
      [176,76,'Pulmonary outflow','The pulmonary arteries carry blood away from the heart to the lung capillaries.'],
      [378,70,'Pulmonary venous return','Pulmonary veins return blood from the lungs to the left atrium.'],
      [348,150,'Left atrium','Blood passes through the mitral valve into the left ventricle.'],
      [295,251,'Left ventricle','Generates pressure for the systemic circulation and ejects blood through the aortic valve.'],
      [266,58,'Aortic outflow','The aorta distributes systemic arterial blood from the left ventricle.'],
    ],
  },
  {
    title:'Respiratory · canine thorax',
    caption:'Follow inspired gas through the trachea, main bronchi and alveoli. The diaphragm helps drive inspiration.',
    art:`<path d="M234 54v102m0 0l-66 46m66-46l65 46" fill="none" stroke="#687e6f" stroke-width="21" stroke-linecap="round"/>
      <path d="M217 136c-13-53-87-43-126 18-55 87-30 117 16 127 41 10 107-22 107-55z" fill="#d6ae9e" stroke="#956b63" stroke-width="3"/>
      <path d="M252 136c13-53 87-43 126 18 55 87 30 117-16 127-41 10-107-22-107-55z" fill="#d6ae9e" stroke="#956b63" stroke-width="3"/>
      <path d="M233 153l-64 45m-13 10l-29 17m42-27l-9 48m75-93l64 45m0 0l37 30m-37-30l11 46" fill="none" stroke="#687e6f" stroke-width="11" stroke-linecap="round"/>
      <g fill="#d8b09e" stroke="#956b63" stroke-width="2"><circle cx="343" cy="241" r="12"/><circle cx="360" cy="241" r="10"/><circle cx="350" cy="257" r="11"/></g>
      <path d="M51 295q189-31 368 0" fill="none" stroke="#7e8b62" stroke-width="11" stroke-linecap="round"/>
      <text x="26" y="27" fill="#526455" font-family="sans-serif" font-size="14">Canine respiratory tract · simplified frontal view</text>`,
    parts:[
      [233,75,'Trachea','Conducts gas between the larynx and the principal bronchi.'],
      [234,154,'Carina','The ridge at the tracheal bifurcation separates entrances into the principal bronchi.'],
      [169,198,'Main bronchus','Conducts gas into a lung and branches into smaller airways.'],
      [96,174,'Lung parenchyma','Contains conducting airways, alveoli and accompanying pulmonary vessels. The schematic omits lobar boundaries.'],
      [352,245,'Alveoli','Terminal air spaces where oxygen and carbon dioxide exchange across the alveolar-capillary interface. Enlarged for clarity.'],
      [237,286,'Diaphragm','Contraction expands the thoracic cavity and supports inspiration.'],
    ],
  },
  {
    title:'Gastrointestinal · canine tract',
    caption:'Follow ingesta from the esophagus to the colon. The liver and pancreas deliver secretions into the small intestine.',
    art:`<path d="M74 68h92q43 0 47 38" fill="none" stroke="#ba8580" stroke-width="18" stroke-linecap="round"/>
      <path d="M211 95q79-43 145 10 16 36-11 63-34 33-90 6-50-20-44-79z" fill="#d3a893" stroke="#9c6655" stroke-width="3"/>
      <path d="M120 103q-46 22-54 73 35 20 83 4 28-8 40-44z" fill="#976a57" stroke="#714d42" stroke-width="3"/>
      <path d="M340 161q52 24 10 64h-61m1 0h-81q-40 0-44 15t31 21h110q25 0 25 17t-29 16h-92" fill="none" stroke="#d9ad94" stroke-width="21" stroke-linecap="round"/>
      <path d="M326 184q-22-8-51 11l-29 5 23 12q42-8 57-28" fill="#dacb8d" stroke="#a29157" stroke-width="3"/>
      <path d="M202 292q-71 8-82-23v-49q0-16 41-18h39v-33" fill="none" stroke="#849571" stroke-width="25" stroke-linecap="round"/>
      <text x="26" y="27" fill="#526455" font-family="sans-serif" font-size="14">Canine gastrointestinal tract · flow schematic</text>`,
    parts:[
      [88,68,'Esophagus','Peristalsis transports swallowed material to the stomach.'],
      [303,131,'Stomach','Stores and mixes ingesta and begins gastric chemical digestion.'],
      [118,145,'Liver','Produces bile and processes substances delivered through portal circulation.'],
      [282,199,'Pancreas','The exocrine portion supplies digestive enzymes and bicarbonate. The endocrine portion releases hormones into blood.'],
      [362,205,'Duodenum','The proximal small intestine receives gastric chyme and bile and pancreatic secretions.'],
      [251,261,'Jejunum and ileum','The small intestine absorbs many nutrients and passes contents to the large intestine.'],
      [119,238,'Colon','Reclaims water and electrolytes, forms feces and transports material distally.'],
    ],
  },
  {
    title:'Urinary · canine tract',
    caption:'Urine leaves the paired kidneys through the ureters and is stored in the bladder before it passes through the urethra.',
    art:`<path d="M145 140q3 55 68 99m117-99q-4 55-67 99" fill="none" stroke="#d5ad6d" stroke-width="10" stroke-linecap="round"/>
      <path d="M126 65c-56-19-78 59-52 102 19 32 68 12 70-17 2-12-17-14-14-29 4-14 33-39-4-56z" fill="#b87a69" stroke="#915646" stroke-width="3"/>
      <path d="M343 65c56-19 78 59 52 102-19 32-68 12-70-17-2-12 17-14 14-29-4-14-33-39 4-56z" fill="#b87a69" stroke="#915646" stroke-width="3"/>
      <path d="M239 270v53" stroke="#b2834e" stroke-width="13" stroke-linecap="round"/>
      <path d="M194 241q0-28 45-27 45-1 45 27 0 35-45 49-45-14-45-49z" fill="#d8b675" stroke="#a87948" stroke-width="3"/>
      <text x="26" y="27" fill="#526455" font-family="sans-serif" font-size="14">Canine urinary tract · simplified dorsal view</text>`,
    parts:[
      [100,103,'Kidney','Nephrons filter plasma and then reabsorb or secrete substances to regulate fluid and electrolytes and form urine.'],
      [139,142,'Renal pelvis','Collects urine from the kidney and funnels it into the ureter.'],
      [179,201,'Ureter','Conducts urine from a kidney to the urinary bladder by peristalsis.'],
      [239,246,'Urinary bladder','Stores urine in a distensible muscular reservoir before voiding.'],
      [239,311,'Urethra','Carries urine from the bladder to the outside. Lumen and course vary by sex and species.'],
    ],
  },
  {
    title:'Musculoskeletal · canine forelimb',
    caption:'Trace the scapula and humerus to the elbow, then move down the forearm to the carpus and digits.',
    art:`<path d="M140 58l166 23-84 112z" fill="#d9d7b9" stroke="#8b8b6a" stroke-width="3"/>
      <path d="M148 63l80 94m-6 34l71 29" stroke="#8b8b6a" stroke-width="8" stroke-linecap="round"/>
      <path d="M232 160l57 60-63 39" fill="none" stroke="#cab591" stroke-width="27" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M286 222l-25 51m13-40l-35 47m0 0l-21 28m30-24l-19 29m29-23l-15 27m18-39l-5 31" fill="none" stroke="#ab9a7b" stroke-width="9" stroke-linecap="round"/>
      <g fill="#f0e5c9" stroke="#8b8b6a" stroke-width="2"><circle cx="231" cy="160" r="9"/><circle cx="286" cy="222" r="9"/><circle cx="253" cy="280" r="9"/></g>
      <path d="M187 160h30m95 61h-12m-48 78v-9" fill="none" stroke="#536756" stroke-width="2" stroke-dasharray="3 4"/>
      <text x="26" y="27" fill="#526455" font-family="sans-serif" font-size="14">Canine thoracic limb · simplified lateral landmarks</text>`,
    parts:[
      [193,85,'Scapula','The shoulder blade is attached to the trunk largely by muscles and articulates with the humerus.'],
      [179,160,'Shoulder joint','The scapular glenoid cavity and humeral head form the joint.'],
      [258,188,'Humerus','The upper limb bone spans the shoulder and elbow.'],
      [324,221,'Elbow joint','The distal humerus articulates with the radius and ulna. The olecranon provides triceps leverage.'],
      [265,252,'Radius and ulna','The paired forearm bones extend toward the carpus.'],
      [252,303,'Carpus and digits','The carpal joints connect the forearm to the metacarpus. Phalanges form the digits.'],
    ],
  },
];

window.showVetAnatomy = function (panel, make, button, selection, sourceLinks) {
  const ns = 'http://www.w3.org/2000/svg';
  function render(index, restoreFocus) {
    const system = anatomySystems[index];
    panel.replaceChildren(make('h2','Interactive anatomy'), make('p','Select a structure on the diagram or from the buttons. Schematics are simplified and are not drawn to scale.'));
    const chooser = selection('Body system', anatomySystems.map((s,i) => [String(i),s.title]), String(index), v => render(Number(v),true));
    const bar = make('div',undefined,'toolbar');
    bar.append(chooser);
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 470 348');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',system.title);
    svg.classList.add('diagram');
    svg.innerHTML = system.art;
    const choices = make('div',undefined,'actions');
    const caption = make('p',system.caption,'caption');
    const output = make('div',undefined,'answer');
    output.setAttribute('aria-live','polite');
    output.append(make('p','Select a numbered structure to see its function.'));
    const markers = [];
    const buttons = [];
    const mark = i => {
      for (const [n,g] of markers.entries()) g.classList.toggle('active',n === i);
      for (const [n,b] of buttons.entries()) b.setAttribute('aria-pressed',String(n === i));
      output.replaceChildren(make('h3',system.parts[i][2]),make('p',system.parts[i][3]));
    };
    system.parts.forEach(([x,y,label], i) => {
      const g = document.createElementNS(ns,'g');
      g.classList.add('structure');
      const circle = document.createElementNS(ns,'circle');
      circle.setAttribute('cx',x);
      circle.setAttribute('cy',y);
      circle.setAttribute('r','16');
      const number = document.createElementNS(ns,'text');
      number.setAttribute('x',x);
      number.setAttribute('y',y);
      number.textContent = i + 1;
      g.append(circle, number);
      g.addEventListener('click',() => mark(i));
      markers.push(g);
      svg.append(g);
      const btn = button((i + 1) + '. ' + label, () => mark(i), 'option');
      btn.classList.remove('option');
      btn.setAttribute('aria-pressed','false');
      buttons.push(btn);
      choices.append(btn);
    });
    panel.append(bar,svg,caption,choices,output,sourceLinks(['umn','merck']));
    if (restoreFocus) chooser.querySelector('select').focus();
  }
  render(0,false);
};
