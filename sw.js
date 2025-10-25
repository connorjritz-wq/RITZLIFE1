const CACHE='ritzlife-v1';
const ASSETS=['./','./index.html','./style.css','./app.js','./manifest.json',
'./catalogs/degrees.json','./catalogs/cars.json','./catalogs/homes.json','./catalogs/markets.json','./catalogs/jobs.json','./catalogs/biznames.json','./catalogs/employees.json',
'./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)))});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',e=>{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
