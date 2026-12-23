/* Site internetsiz de açılabilsin diye son hali saklar. Kural: önce internet, olmazsa saklanan kopya.
   Sesler ve büyük haritalar burada saklanmaz. Sorun çıkarsa KAPALI = true yapıp yayınlamak yeterli: herkesin tarayıcısından kalkar. */
const KAPALI = false, AD = 'masa-3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('masa-') && (KAPALI || k !== AD)) await caches.delete(k);
  if (KAPALI) { await self.registration.unregister(); return; }
  await self.clients.claim();
})()));
// Yeni sürüm gelince (?v= değişince) aynı dosyanın eski kopyasını sil; eskiyle yeni karışmasın.
async function put(c, key, x) {
  await c.put(key, x); const p = key.split('?')[0];
  if (key !== p) for (const k of await c.keys()) if (k.url !== key && k.url.split('?')[0] === p) await c.delete(k);
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (KAPALI || r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || /\/(audio|tests)\//.test(u.pathname) || (/\/img\/maps\//.test(u.pathname) && !/kucuk/.test(u.pathname))) return;
  const key = r.mode === 'navigate' ? u.origin + u.pathname : r.url;
  e.respondWith((async () => {
    const c = await caches.open(AD), old = () => c.match(key);
    const net = fetch(r).then(x => { if (x.ok && x.type === 'basic') { const y = x.clone(); e.waitUntil(put(c, key, y)); } return x; });
    // Çok yavaş internette 6 sn bekle, sonra elde kopya varsa onu göster.
    const slow = new Promise(res => setTimeout(async () => res(await old()), 6000));
    try { return (await Promise.race([net, slow])) || await net; }
    catch (x) { const o = await old(); if (o) return o; throw x; }
  })());
});
