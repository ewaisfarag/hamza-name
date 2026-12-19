const CACHE = 'hamza-v24';
const ASSETS = ['./','./index.html','./styles.css','./js/icons.js','./js/letters.js','./js/audio.js','./js/trace.js','./js/app.js',
  './manifest.webmanifest','./assets/fonts/BalooBhaijaan2-arabic.woff2','./assets/fonts/AmiriForms.ttf','./icons/icon-192.png','./icons/icon-512.png',
  './assets/audio/name.mp3','./assets/audio/letter_haa.mp3','./assets/audio/letter_meem.mp3','./assets/audio/letter_zay.mp3','./assets/audio/letter_taa.mp3','./assets/audio/spell.mp3','./assets/audio/bravo_name.mp3','./assets/audio/knows_writes.mp3','./assets/audio/lets_write.mp3','./assets/audio/excellent.mp3','./assets/audio/correct.mp3','./assets/audio/try_again.mp3','./assets/audio/trace_dots.mp3','./assets/audio/watch_first.mp3','./assets/audio/write_alone.mp3','./assets/audio/you_did_it.mp3'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()).catch(()=>self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, {ignoreSearch:true}).then(r => r || fetch(e.request).then(resp => {
    const copy = resp.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
    return resp;
  }).catch(() => caches.match('./index.html'))));
});
