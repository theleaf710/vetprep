'use strict';

const CACHE = 'vetprep-autumn-v4';
const names = ['./', 'index.html', 'styles.css', 'study-data.js', 'app.js',
  'anatomy.js', 'manifest.json', 'icon-192.png', 'icon-512.png', 'study.pdf'];
const urls = new Set(names.map(name => new URL(name,self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(names.map(name => new Request(name,{cache:'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key =>
      key !== CACHE && (key.startsWith('vetprep-') || key === 'vetprep')
    ).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  url.search = '';
  if (!urls.has(url.href)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const response = await cache.match(url.href);
    if (response && url.pathname.endsWith('/study.pdf') && event.request.headers.has('Range')) {
      return pdfRange(response,event.request.headers.get('Range'));
    }
    if (response) return response;
    return fetch(event.request);
  }));
});

async function pdfRange(response,header) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return response;
  const body = await response.arrayBuffer();
  const size = body.byteLength;
  const start = match[1] ? Number(match[1]) : Math.max(size - Number(match[2]),0);
  const end = match[1] && match[2] ? Math.min(Number(match[2]),size - 1) : size - 1;
  if (start > end || start >= size) {
    return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  }
  return new Response(body.slice(start,end + 1),{status:206,headers:{
    'Content-Type':'application/pdf',
    'Content-Range':'bytes '+start+'-'+end+'/'+size,
    'Content-Length':String(end - start + 1),
    'Accept-Ranges':'bytes',
  }});
}
