/* Bağlantı: ücretsiz, hesapsız, herkese açık MQTT sunucusu üzerinden (WebSocket).
   Her parça (harita ayarı, her token, her karakter, sıra) ayrı "retained" mesaj olarak saklanır;
   yeni giren herkes son hali hemen alır. GM'in tarayıcısı her şeyin yedeğini tutar ve gerekirse yeniden yollar. */
(function () {
  const BROKERS = [
    { n: 'HiveMQ', url: 'wss://broker.hivemq.com:8884/mqtt' },
    { n: 'EMQX', url: 'wss://broker.emqx.io:8084/mqtt' }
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
      setStatus('online'); Net.connectedOnce = true; return;
    }
    setStatus('connecting');
    const c = mqtt.connect(b.url, {
      clientId: 'dm_' + pid.slice(0, 10) + '_' + Math.random().toString(36).slice(2, 7),
      keepalive: 30, reconnectPeriod: 2500, connectTimeout: 10000, clean: true, resubscribe: false,
      will: { topic: Net.base + 'p/' + pid, payload: JSON.stringify({ on: 0, pid }), qos: 1, retain: true }
    });
    Net.client = c;
    // Bağlanınca: abone ol, sonra kendimize bir işaret mesajı yolla. İşaret geri geldiğinde
    // sunucudaki kayıtlı son haller de gelmiş demektir; eksikleri ancak o zaman yeniden yolla.
    let readyT = 0;
    const ready = n => {
      if (Net.syncN !== n) return; Net.syncN = null; clearTimeout(readyT);
      Net.lastSync = Date.now();
      setStatus('online');
      handlers.onOnline && handlers.onOnline(!Net.connectedOnce);
      Net.connectedOnce = true;
    };
    c.on('connect', () => {
      c.subscribe(Net.base + '#', { qos: 1 }, () => {
        const n = Math.random().toString(36).slice(2, 10);
        Net.syncN = n;
        c.publish(Net.base + 'e/sync/' + n, '1', { qos: 1, retain: false });
        readyT = setTimeout(() => ready(n), 6000);
      });
    });
    c.on('reconnect', () => setStatus('connecting'));
    c.on('offline', () => setStatus('offline'));
    c.on('close', () => { if (Net.status === 'online') setStatus('offline'); });
    c.on('error', e => { console.warn('mqtt', e && e.message); });
    c.on('message', (topic, buf) => {
      const path = topic.slice(Net.base.length);
      if (path.startsWith('e/sync/')) { if (Net.syncN && path === 'e/sync/' + Net.syncN) ready(Net.syncN); return; }
      let data = null;
      if (buf && buf.length) {
        try { data = JSON.parse(new TextDecoder().decode(buf)); } catch (e) { return; }
      }
      handlers.onMsg && handlers.onMsg(path, data);
    });
  };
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
    else if (Date.now() - hiddenAt > 10000) Net.resync();
  });
  addEventListener('online', () => { const c = Net.client; if (c && !c.connected) { try { c.reconnect(); } catch (e) { } } });
  Net.del = function (path) { return Net.pub(path, null, true); };
  Net.event = function (path, obj) { return Net.pub(path, obj, false); };

  window.Net = Net;
})();
