/* Bağlantı: ücretsiz, hesapsız, herkese açık MQTT sunucusu üzerinden (WebSocket).
   Her parça (harita ayarı, her token, her karakter, sıra) ayrı "retained" mesaj olarak saklanır;
   yeni giren herkes son hali hemen alır. GM'in tarayıcısı her şeyin yedeğini tutar ve gerekirse yeniden yollar. */
(function () {
  const BROKERS = [
    { n: 'HiveMQ', url: 'wss://broker.hivemq.com:8884/mqtt' },
    // Yedek: shiftr.io'nun herkese açık sunucusu. Kullanıcı adı ve şifre gizli değil, sitesinde herkes için yazar.
    // (EMQX kullanılmıyor: kayıtlı mesajları artık saklamıyor, sonradan giren masayı boş görüyordu.)
    { n: 'shiftr.io', url: 'wss://public.cloud.shiftr.io:443', opt: { username: 'public', password: 'public' } }
  ];
  const Net = {
    BROKERS, client: null, base: '', status: 'off', handlers: {}, connectedOnce: false, brokerIdx: 0
  };

  Net.connect = function (room, brokerIdx, pid, handlers) {
    Net.handlers = handlers;
    Net.brokerIdx = brokerIdx || 0;
    Net.base = 'dndmasa/v1/' + room + '/';
    const b = BROKERS[Net.brokerIdx] || BROKERS[0];
    // Otomatik testler (tests/regress.html): ağ yok; gönderilenler Net.sent'e yazılır,
    // gelen mesajları test kendisi Net.handlers.onMsg ile verir.
    if (/[?&]nonet=1(&|$)/.test(location.search)) {
      Net.sent = [];
      Net.client = { connected: true, options: {}, on() { }, subscribe(t, o, cb) { cb && cb(); }, unsubscribe() { }, reconnect() { },
        publish(t, p) { Net.sent.push([t.slice(Net.base.length), p ? JSON.parse(p) : null]); } };
      setStatus('online'); Net.connectedOnce = true; setTimeout(() => handlers.onOnline && handlers.onOnline(true), 0); return;
    }
    Net.fresh = () => open(b, pid, 0);
    Net.fresh();
  };
  // Ücretsiz sunucu bazen bağlantıyı kabul edip hiç veri göndermiyor, telefon da uyanınca ölü bir bağlantıyı
  // açık sanabiliyor. O yüzden bağlanınca ve arada bir kendimize işaret mesajı yollarız; geri gelmezse yeni bağlantı açarız.
  let guard = 0, beatT = 0, beatN = null;
  const mark = () => Math.random().toString(36).slice(2, 10);
  function open(b, pid, fails) {
    const old = Net.client; clearTimeout(guard); clearTimeout(beatT); beatN = null; Net.syncN = null;
    if (old) { Net.client = null; try { old.end(true); } catch (e) { } }
    setStatus('connecting');
    const c = mqtt.connect(b.url, Object.assign({
      clientId: 'dm_' + pid.slice(0, 10) + '_' + Math.random().toString(36).slice(2, 7),
      keepalive: 30, reconnectPeriod: 2000, connectTimeout: 9000, clean: true, resubscribe: false,
      will: { topic: Net.base + 'p/' + pid, payload: JSON.stringify({ on: 0, pid }), qos: 1, retain: true }
    }, b.opt));
    Net.client = c;
    const live = () => Net.client === c;
    const again = () => { if (live()) open(b, pid, fails + 1); };
    // Veri geldikçe süre uzar (yavaş telefonda büyük harita inerken bağlantı kesilmesin).
    const watch = () => { clearTimeout(guard); guard = setTimeout(again, Math.min(20000, 5000 + fails * 4000)); };
    // İşaret geri geldiyse sunucudaki kayıtlı son haller de gelmiş demektir; eksikleri ancak o zaman yeniden yolla.
    const ready = () => {
      Net.syncN = null; clearTimeout(guard); fails = 0;
      Net.lastSync = Date.now();
      setStatus('online');
      const first = !Net.connectedOnce; Net.connectedOnce = true;
      Net.handlers.onOnline && Net.handlers.onOnline(first);
    };
    Net.beat = () => {
      if (!live() || !c.connected || Net.status !== 'online' || beatN) return;
      beatN = mark(); c.publish(Net.base + 'e/sync/' + beatN, '1', { qos: 0, retain: false });
      clearTimeout(beatT); beatT = setTimeout(again, 7000);
    };
    c.on('connect', () => {
      if (!live()) return;
      Net.syncN = null; watch(); Net.handlers.onFresh && Net.handlers.onFresh();
      c.subscribe(Net.base + '#', { qos: 1 }, () => {
        if (!live()) return;
        Net.syncN = mark();
        c.publish(Net.base + 'e/sync/' + Net.syncN, '1', { qos: 1, retain: false });
      });
    });
    c.on('reconnect', () => { if (live()) { clearTimeout(beatT); beatN = null; setStatus('connecting'); } });
    c.on('offline', () => { if (live()) setStatus('offline'); });
    c.on('close', () => { if (live()) { clearTimeout(guard); clearTimeout(beatT); beatN = null; if (Net.status === 'online') setStatus('offline'); } });
    c.on('error', e => { console.warn('mqtt', e && e.message); });
    c.on('message', (topic, buf) => {
      if (!live()) return;
      const path = topic.slice(Net.base.length);
      if (path.startsWith('e/sync/')) {
        const n = path.slice(7);
        if (Net.syncN === n) ready(); else if (beatN === n) { beatN = null; clearTimeout(beatT); }
        return;
      }
      if (Net.status !== 'online') watch();
      let data = null;
      if (buf && buf.length) {
        try { data = JSON.parse(new TextDecoder().decode(buf)); } catch (e) { return; }
      }
      // Tek bir mesajdaki hata dışarı taşarsa mqtt.js sıradaki bütün mesajları bekletir ve telefon sağır kalır.
      try { Net.handlers.onMsg && Net.handlers.onMsg(path, data); } catch (e) { console.warn('Mesaj işlenemedi:', path, e); }
    });
  }
  setInterval(() => { if (Net.beat && !document.hidden) Net.beat(); }, 40000);
  // "Tekrar dene": beklemeden yepyeni bir bağlantı aç.
  Net.retry = () => { if (Net.fresh && Net.status !== 'online') Net.fresh(); };
  // GM diğer sunucuda mı? Kısa bir bağlantıyla yalnızca "kim masada" bilgisine bakılır.
  Net.probe = idx => new Promise(res => {
    const b = BROKERS[idx]; if (!b || !window.mqtt || !Net.fresh) return res(false);
    let done = false, c = null; const fin = v => { if (done) return; done = true; clearTimeout(t); try { c && c.end(true); } catch (e) { } res(v); };
    const t = setTimeout(() => fin(false), 8000);
    try {
      c = mqtt.connect(b.url, Object.assign({ clientId: 'dmq_' + mark(), keepalive: 30, reconnectPeriod: 0, connectTimeout: 6000, clean: true }, b.opt));
      c.on('connect', () => c.subscribe(Net.base + 'p/+', { qos: 0 }));
      c.on('message', (topic, buf) => { try { const p = JSON.parse(new TextDecoder().decode(buf)); if (p && p.role === 'gm' && p.on && Math.abs(Date.now() - p.t) < 150000) fin(true); } catch (e) { } });
      c.on('error', () => fin(false)); c.on('close', () => fin(false));
    } catch (e) { fin(false); }
  });
  function setStatus(s) { Net.status = s; Net.handlers.onStatus && Net.handlers.onStatus(s); }

  Net.pub = function (path, obj, retain) {
    // Bağlantı yokken kuyruğa yazma: geri gelince uygulama eksikleri kendisi yeniden yollar.
    if (!Net.client || !Net.client.connected) return false;
    const payload = obj === null || obj === undefined ? '' : JSON.stringify(obj);
    Net.client.publish(Net.base + path, payload, { qos: 1, retain: retain !== false });
    return Net.status === 'online';
  };
  // Durum parçalarını sunucudan yeniden iste (abonelik yenilenince kayıtlı son haller tekrar gelir).
  const STATE = ['m', 'init', 'log', 't/+', 'c/+', 'p/+'];
  Net.resync = function () {
    const c = Net.client; if (!c || !c.connected) return;
    const tops = STATE.map(s => Net.base + s);
    c.subscribe(tops, { qos: 1 }, () => { setTimeout(() => { if (c.connected) c.unsubscribe(tops); }, 4000); });
    Net.lastSync = Date.now();
  };
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    const c = Net.client; if (!c) return;
    if (!c.connected) { try { c.reconnect(); } catch (e) { } }
    else if (Date.now() - hiddenAt > 10000) { Net.resync(); Net.beat && Net.beat(); }
  });
  addEventListener('online', () => { const c = Net.client; if (c && !c.connected) { try { c.reconnect(); } catch (e) { } } });
  Net.del = function (path) { return Net.pub(path, null, true); };
  Net.event = function (path, obj) { return Net.pub(path, obj, false); };

  window.Net = Net;
})();
