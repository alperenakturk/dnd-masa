/* Masaya giriş ve geri dönüş: cihaz kimliği, ana sayfa, katılma, var olan karakteri seçme,
   otomatik yedekler, kopunca toparlanma. Kural basit: karakter masada durur, oyuncu ona bağlanır.
   Sahiplik kanıtı karakterin "owner" alanıdır (cihazın rastgele kimliği). Kanıt kaybolduysa
   (telefon değişti, tarayıcı verisi silindi) oyuncu listeden karakterini seçer. */
(function () {
  const App = window.App, D = window.D, R = window.R, Net = window.Net;
  const { $, $$, esc, deep, uid } = App;
  const S = App.S, IDB = App.IDB, NS = App.NS, I = App.int;
  const Ses = App.Session = {};
  const LS = {
    get(k) { try { return localStorage.getItem(NS + k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(NS + k, v); } catch (e) { } },
    del(k) { try { localStorage.removeItem(NS + k); } catch (e) { } },
    json(k) { try { return JSON.parse(LS.get(k) || 'null'); } catch (e) { return null; } }
  };
  const low = s => String(s || '').trim().toLocaleLowerCase('tr');
  const PID = /^[a-z0-9_-]{2,40}$/i, ROOM = /^[a-z0-9-]{3,40}$/;

  // ---------- Kimlik ----------
  // Kimlik iki yerde durur (localStorage + IndexedDB); biri silinirse diğerinden geri gelir.
  let myPid = '';
  async function identity() {
    let p = LS.get('dm.pid'); if (!PID.test(p || '')) p = await IDB.get('pid'); if (!PID.test(p || '')) p = uid('p') + uid();
    LS.set('dm.pid', p); IDB.set('pid', p); myPid = p; return p;
  }
  async function readMe(room) {
    let me = LS.json('dm.me.' + room); if (!me) me = await IDB.get('me:' + room);
    return me && me.name && PID.test(me.pid || '') ? { pid: me.pid, name: String(me.name).slice(0, 24), role: me.role === 'gm' ? 'gm' : 'player' } : null;
  }
  function saveMe(me) { LS.set('dm.me.' + S.room, JSON.stringify(me)); IDB.set('me:' + S.room, me); LS.set('dm.lastName', me.name); }
  function forgetMe(room) { LS.del('dm.me.' + room); return IDB.del('me:' + room); }

  // ---------- Son masalar ----------
  const rooms = () => (LS.json('dm.rooms') || []).filter(r => r && ROOM.test(r.room || ''));
  const putRooms = l => LS.set('dm.rooms', JSON.stringify(l.slice(0, 12)));
  Ses.remember = function () {
    if (!S.me || !S.room || S.gone) return;
    const c = App.myChars()[0], l = rooms().filter(r => r.room !== S.room);
    const e = { room: S.room, b: S.broker, title: S.meta.title || '', name: S.me.name, role: S.me.role, ts: Date.now() };
    if (c && S.me.role !== 'gm') { e.char = c.name; e.kind = kindOf(c); }
    putRooms([e, ...l]);
  };
  const kindOf = c => { const sp = D.SPECIES[c.species], cl = D.CLASSES[c.cls]; return `${sp ? sp.n : ''} ${cl ? cl.n : ''}`.trim(); };
  // Eski sürümden kalan masaları da listeye al.
  async function allRooms() {
    const l = rooms(), have = new Set(l.map(r => r.room)), pre = NS + 'dm.me.';
    const keys = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(pre)) keys.push(k.slice(pre.length)); } } catch (e) { }
    for (const room of keys) {
      if (have.has(room) || !ROOM.test(room)) continue;
      const me = LS.json('dm.me.' + room), d = await IDB.get('room:' + room); if (!me || !me.name) continue;
      const c = d && Object.values(d.chars || {}).find(x => x.owner === me.pid), log = d && d.log && d.log[d.log.length - 1];
      l.push({ room, b: 0, title: (d && d.meta && d.meta.title) || '', name: me.name, role: me.role, char: c && c.name, kind: c && kindOf(c), ts: (log && log.ts) || 0 });
    }
    return l.sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 12);
  }
  function ago(ts) {
    if (!ts) return ''; const m = Math.round((Date.now() - ts) / 60000);
    if (m < 2) return 'az önce'; if (m < 60) return m + ' dakika önce'; const h = Math.round(m / 60); if (h < 24) return h + ' saat önce';
    const d = Math.round(h / 24); return d === 1 ? 'dün' : d < 14 ? d + ' gün önce' : Math.round(d / 7) + ' hafta önce';
  }
  Ses.ago = ago;

  // ---------- Açılış ----------
  function randomRoom() {
    const w = ['ejder', 'zindan', 'kale', 'orman', 'magara', 'kule', 'tapinak', 'taverna', 'liman', 'harabe', 'golge', 'yildiz'];
    const ch = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = '';
    for (let i = 0; i < 5; i++) s += ch[R.rnd(ch.length) - 1];
    return w[R.rnd(w.length) - 1] + '-' + s;
  }
  function parseHash() {
    let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) { }
    h = h.trim().toLowerCase(); if (!h) return null;
    const [room, b] = h.split('~');
    if (!ROOM.test(room)) return null;
    return { room, broker: Math.min(Net.BROKERS.length - 1, Math.max(0, +b || 0)) };
  }
  const tag = (room, b) => room + (b ? '~' + b : '');

  async function boot() {
    FX.init();
    await IDB.open();
    const pid = await identity(), h = parseHash();
    if (!h) return showLanding();
    S.room = h.room; S.broker = h.broker;
    const d = await IDB.get('room:' + S.room);
    if (d) Object.assign(S, { meta: d.meta || S.meta, toks: d.toks || {}, chars: d.chars || {}, init: d.init || S.init, log: d.log || [], dead: d.dead || {}, base: d.base || {}, pend: d.pend || {} });
    Object.values(S.chars).forEach(App.fixChar);
    await loadGM(d); await loadBackups(); syncTabs();
    const me = await readMe(S.room);
    Net.connect(S.room, S.broker, pid, {
      onMsg: I.onMsg, onStatus: s => { I.setConn(s); onConn(s); },
      // Yeni abonelikte sunucu bütün kayıtlı halleri baştan yollar: "sunucuda ne var" bilgisini sıfırla ki eksilen fark edilsin.
      onFresh: () => { S.seen = {}; },
      onOnline: () => {
        App.askAll();
        App.synced = true;
        if (App.whenSynced) { const w = App.whenSynced; App.whenSynced = null; setTimeout(w, 0); }
        if (S.me) I.announce(); else Ses.refresh();
        setTimeout(I.keeperSync, 200);
      }
    });
    if (me) enter(me); else showJoin();
  }

  function enter(me, opt) {
    opt = opt || {};
    S.me = me;
    $('#gate').hidden = true; $('#gate').innerHTML = ''; $('#app').hidden = false;
    document.body.classList.toggle('is-gm', me.role === 'gm');
    document.body.classList.toggle('is-player', me.role !== 'gm');
    if (Net.status === 'online') { I.announce(); setTimeout(I.keeperSync, 300); }
    I.buildNav();
    App.Board.init();
    S.ui.sideTab = me.role === 'gm' ? 'init' : 'sheet';
    App.showTab(App.phone() ? 'board' : S.ui.sideTab);
    App.render(); Ses.remember(); awake();
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => { }); } catch (e) { }
    if (me.role === 'gm') { if (!S.meta.v) App.setMeta(deep(S.meta), true); setTimeout(() => App.tour(), 600); return; }
    // Karakteri olmayan oyuncu: önce boştaki karakterleri göster, yoksa oluşturma ekranını aç.
    const go = async () => {
      if (opt.drop) Ses.release();
      if (opt.claim && S.chars[opt.claim]) {
        // Giriş ekranında kimin masada olduğu henüz bilinmiyor olabilir; almadan önce bir daha bak.
        const c = S.chars[opt.claim]; if (!opt.sure && isBusy(c) && !await sureBusy(c)) return Ses.choose();
        if (Ses.claim(opt.claim)) App.tour(); return;
      }
      if (App.myChars().length || App.Wizard.isOpen() || $('#dialog').open) return;
      if (!opt.fresh && Ses.claimable().length) return Ses.choose();
      if (App.opt('edit')) App.Wizard.start();
    };
    if (App.synced) go(); else App.whenSynced = () => setTimeout(go, 600);
  }

  // ---------- Karakter kartları ----------
  // Boşta: oyuncusu şu an masada olmayan karakter. GM ayarı kapalıysa yalnızca kendi adınla açılmış olanlar gelir.
  const isBusy = c => !!c.owner && App.isOn(S.pres[c.owner]) && c.owner !== (S.me ? S.me.pid : myPid);
  Ses.isBusy = isBusy;
  const roster = name => Object.values(S.chars).filter(c => !c.npc && (App.opt('claim') || low(c.ownerName) === low(name || (S.me && S.me.name))))
    .sort((a, b) => isBusy(a) - isBusy(b) || String(a.name).localeCompare(String(b.name), 'tr'));
  Ses.claimable = () => roster().filter(c => !isBusy(c) && !(S.me && c.owner === S.me.pid));
  App.ownerLabel = c => {
    if (c.npc) return 'NPC / GM';
    if (!c.owner) return 'oyuncusu yok';
    const p = S.pres[c.owner], n = (p && p.name) || c.ownerName || '';
    return App.isOn(p) ? n : n ? n + ' (şu an yok)' : 'oyuncusu yok';
  };
  function card(c, attr) {
    const busy = isBusy(c), who = (c.owner && S.pres[c.owner] && S.pres[c.owner].name) || c.ownerName;
    return `<button class="cc ${busy ? 'busy' : ''}" ${attr}><img src="${App.avatarURL(c)}" alt=""><span><b>${esc(c.name || 'İsimsiz')}</b><small>${esc(kindOf(c))} ${+c.level || 1}${who && !busy ? ' · en son: ' + esc(who) : ''}</small></span><em>${busy ? esc(who || 'biri') + ' oynuyor' : 'Boşta'}</em></button>`;
  }

  // ---------- Karakteri sahiplen ----------
  // Kimlik değiştirmiyoruz: karakterin sahibi bu cihaz olur, bütün cihazlar bunu görür.
  Ses.claim = function (id) {
    const live = S.chars[id]; if (!live || !S.me) { App.toast('Bu karakter artık masada değil.', 'err'); return false; }
    const c = deep(live), old = c.owner;
    c.owner = S.me.pid; c.ownerName = S.me.name; c.npc = false; App.setChar(c, true); S.ui.charId = id;
    if (old && old !== S.me.pid && !App.isOn(S.pres[old]) && !Object.values(S.chars).some(x => x.owner === old)) { delete S.pres[old]; Net.del('p/' + old); }
    Ses.remember(); App.render(); App.toast(c.name + ' artık sende.'); return true;
  };
  async function sureBusy(c) {
    const who = (S.pres[c.owner] || {}).name || c.ownerName || 'biri';
    return App.confirm(`${c.name} şu an açık görünüyor`, `${who} adıyla başka bir cihazda açık. Telefon değiştirdiysen ya da eski sayfa takıldıysa devam et. Başkasının karakteriyse vazgeç.`, 'Benim, devam et');
  }
  // Oyun içinden karakter seçme / değiştirme.
  Ses.choose = async function () {
    const all = roster().filter(c => c.owner !== S.me.pid), mine = App.myChars(), free = all.filter(c => !isBusy(c)), busy = all.filter(isBusy);
    const sec = (t, l) => (l.length ? `<h4>${t}</h4><div class="ccs">${l.map(c => card(c, `value="c:${c.id}"`)).join('')}</div>` : '');
    const v = await App.dialog(`<form method="dialog" class="dlg choose"><h3>${mine.length ? 'Karakter değiştir' : 'Hangi karakterle oynuyorsun?'}</h3>
      <p class="muted">${mine.length ? 'Şu anki karakterin masada kalır, istediğin zaman geri geçersin.' : 'Daha önce oynadıysan karakterine dokun, kaldığın yerden devam et.'}</p>
      ${sec('Senin karakterlerin', mine.length > 1 ? mine : [])}${sec('Boşta', free)}
      ${busy.length ? `<details class="more"><summary>Şu an oynananlar (${busy.length})</summary><div class="ccs">${busy.map(c => card(c, `value="c:${c.id}"`)).join('')}</div></details>` : ''}
      ${all.length || mine.length > 1 ? '' : '<p class="empty small">Masada boşta karakter yok.</p>'}
      ${App.opt('edit') ? '<button class="btn primary big" value="new">Yeni karakter oluştur</button>' : '<p class="small muted">Yeni karakter kurma GM tarafından kapatılmış.</p>'}
      <div class="btnrow end"><button class="btn" value="">${mine.length ? 'Vazgeç' : 'Şimdilik izleyeyim'}</button></div></form>`);
    if (v === 'new') return App.Wizard.start();
    if (!v.startsWith('c:')) return;
    const c = S.chars[v.slice(2)]; if (!c) return App.toast('Bu karakter artık masada değil.', 'err');
    if (c.owner === S.me.pid) { S.ui.charId = c.id; App.render(); return; }
    if (isBusy(c) && !await sureBusy(c)) return Ses.choose();
    Ses.claim(c.id);
  };
  // Karakterim başka bir cihaza ya da oyuncuya geçti.
  Ses.moved = async function (was, now, by) {
    if (!S.me) return; // giriş ekranı: karakter kartları zaten yenileniyor
    if (App.isGM()) { if (by !== S.me.pid && now.owner && !now.npc && was.id && App.synced) App.toast(`${now.ownerName || 'Bir oyuncu'}, ${now.name} karakterine geçti.`); return; }
    if (was.owner !== S.me.pid || now.owner === S.me.pid || !App.synced || $('#dialog').open || App.Wizard.isOpen()) return;
    const gm = (S.pres[by] || {}).role === 'gm';
    const v = await App.dialog(`<form method="dialog" class="dlg"><h3>${esc(now.name)} artık bu cihazda değil</h3><p>${gm ? 'GM bu karakteri başka birine verdi.' : `${esc(now.ownerName || 'Biri')} bu karakteri başka bir cihazda açtı. Telefon ya da bilgisayar değiştirdiysen bu sayfayı kapatabilirsin.`}</p>
      <div class="btnrow end"><button class="btn" value="">Kapat</button>${gm ? '' : '<button class="btn" value="back">Bu cihaza geri al</button>'}<button class="btn primary" value="pick">Karakter seç</button></div></form>`);
    if (v === 'back') Ses.claim(now.id); if (v === 'pick') Ses.choose();
  };

  // ---------- Ana sayfa ----------
  function gateHeroes() {
    const H = (D.HEROES || []).slice(); if (!H.length) return '';
    const pick = ['fighter', 'wizard', 'rogue', 'cleric', 'barbarian'].map(k => H.find(h => h.cls === k)).filter(Boolean);
    return `<div class="gate-heroes" aria-hidden="true">${pick.map(h => { const e = D.CLASSES[h.cls].equip; return `<img src="${Avatar.url(h.avatar, h.species, { armor: e.armor, shield: e.shield, weapons: e.weapons, cls: h.cls })}" alt="">`; }).join('')}</div>`;
  }
  async function showLanding() {
    $('#gate').hidden = false; $('#app').hidden = true;
    const l = await allRooms();
    $('#gate').innerHTML = `<div class="gate-card">${gateHeroes()}
      <div class="brand big">${App.logo()}<div><h1>Masa</h1><p>Arkadaşlarınla D&D oynamak için ortak harita, karakter ve zar.</p></div></div>
      ${l.length ? `<section class="recent"><h2>Son masaların</h2><ul>${l.map((r, i) => `<li><button class="rc ${i ? '' : 'first'}" data-gate="open" data-room="${esc(tag(r.room, r.b))}"><b>${esc(r.title || r.room)}</b><small>${esc(r.role === 'gm' ? 'GM olarak' : (r.char ? r.char + (r.kind ? ', ' + r.kind : '') : r.name + ' adıyla'))}${r.ts ? ' · ' + ago(r.ts) : ''}</small><em>Devam et</em></button><button class="icon" data-gate="forget" data-room="${esc(r.room)}" aria-label="${esc(r.title || r.room)} masasını listeden kaldır">✕</button></li>`).join('')}</ul></section>` : ''}
      <form data-gate="joinform" class="joinrow"><input name="code" placeholder="Masa kodu (ör. ejder-ab12c)" aria-label="Masa kodu" autocomplete="off" autocapitalize="off"><button class="btn primary">Katıl</button></form>
      <p class="muted small">Oyuncuysan GM'in gönderdiği linke tıklaman yeterli.</p>
      <p class="or">ya da</p>
      <button class="btn big" data-gate="new">Yeni masa kur (oyunu sen yöneteceksen)</button>
      ${App.footer()}
    </div>`;
  }

  // ---------- Katılma ekranı ----------
  // Herkes oyuncu olarak girer. GM girişi küçük bir düğmenin arkasında ve şifreli.
  const isNewGM = () => { try { return sessionStorage.getItem('dm.newgm') === S.room; } catch (e) { return false; } };
  function showJoin() {
    $('#gate').hidden = false; $('#app').hidden = true;
    const last = LS.get('dm.lastName') || '', wantGM = isNewGM();
    const name = `<label class="field">Adın<input name="name" maxlength="24" value="${esc(last)}" placeholder="ör. Ayşe" autocomplete="nickname" required></label>`;
    const pw = `<label class="field">GM şifresi<input name="pw" type="password" maxlength="60" autocomplete="off" placeholder="${wantGM ? 'En az 4 karakter' : 'Şifre'}"></label>`;
    $('#gate').innerHTML = wantGM ? `<form class="gate-card" data-gate="join" novalidate>
      <div class="brand">${App.logo()}<div><h1>Masanı kur</h1><p>Kod: <b>${esc(S.room)}</b></p></div></div>
      ${name}<label class="field">Masanın adı <input name="title" maxlength="40" placeholder="ör. Cuma one-shot'ı"></label>
      ${App.pwOK ? pw + '<p class="muted small">Oyuncular yanlışlıkla GM olarak giremesin diye. Başka yerde kullandığın bir şifreyi yazma.</p>' : ''}
      <p class="err" data-err hidden></p>
      <button class="btn primary big" value="gm">Masayı kur</button><button type="button" class="linkbtn backhome" data-gate="home">Ana sayfaya dön</button>${App.footer()}</form>`
      : `<form class="gate-card" data-gate="join" novalidate>
      <div class="brand">${App.logo()}<div><h1 class="jt"></h1><p>Masa kodu: <b>${esc(S.room)}</b></p></div></div>
      ${name}<p class="err" data-err hidden></p>
      <button class="btn primary big joinbtn" value="player">Oyuna gir</button>
      <div class="claims" aria-live="polite"></div>
      <details class="gmdoor"><summary>${App.ic('u-gear')} GM girişi</summary>
        <p class="muted small">Oyunu sen yönetiyorsan. Oyuncuysan buna gerek yok.</p>
        ${App.pwOK ? pw : ''}<button class="btn" value="gm">GM olarak gir</button></details>
      <button type="button" class="linkbtn backhome" data-gate="home">Ana sayfaya dön</button>
      ${App.footer()}</form>`;
    Ses.refresh();
    setTimeout(() => { const i = $('#gate input[name=name]'); if (i && !App.phone()) i.focus(); }, 50);
  }
  // Masadaki karakterler geldikçe listeyi yenile; yazılan ad ve odak bozulmaz.
  Ses.refresh = function () {
    const f = $('#gate form[data-gate=join]'); if (!f || isNewGM()) return;
    App.setHTML($('.jt', f), esc(S.meta.title || 'Masaya katıl'));
    const l = roster(f.name.value), known = S.meta.v || l.length, free = l.filter(c => !isBusy(c));
    App.setHTML($('.joinbtn', f), l.length ? 'Yeni karakterle gir' : 'Oyuna gir');
    App.setHTML($('.claims', f), l.length ? `<h2>Daha önce oynadın mı?</h2><p class="muted small">Karakterine dokun, kaldığın yerden devam et.</p><div class="ccs">${free.map(c => card(c, `type="button" data-gate="claim" data-id="${c.id}"`)).join('')}</div>${l.length > free.length ? `<details class="more" ${free.length ? '' : 'open'}><summary>Şu an oynananlar (${l.length - free.length})</summary><div class="ccs">${l.filter(isBusy).map(c => card(c, `type="button" data-gate="claim" data-id="${c.id}"`)).join('')}</div></details>` : ''}`
      : !App.synced ? '<p class="muted small">Masa yükleniyor…</p>'
        : known ? '<p class="muted small">Kayıt yok. Karakterin masada saklanır, sonra buradan geri dönersin.</p>'
          : '<div class="note warnbox"><b>Bu kodla açılmış bir masa bulamadım.</b> Kodu ya da linki kontrol et. Oyunu sen yöneteceksen <button type="button" class="linkbtn" data-gate="make">bu kodla masa kur</button>.</div>');
  };

  const err = (f, t, soft) => { const er = $('[data-err]', f); er.textContent = t || ''; er.className = soft ? 'muted' : 'err'; er.hidden = !t; };
  // Masadaki karakterler henüz gelmediyse kısa bekle; yoksa dönen oyuncu karakterini bulamaz.
  function waitSync(f, ms) {
    if (App.synced) return Promise.resolve();
    const btns = $$('button', f); err(f, 'Masaya bağlanılıyor…', true); btns.forEach(b => { b.disabled = true; });
    return new Promise(res => { let done = false; const go = () => { if (done) return; done = true; $$('button', f).forEach(b => { b.disabled = false; }); err(f, ''); res(); }; App.whenSynced = go; setTimeout(go, ms); });
  }
  const readName = f => (f.name.value || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  function join(name, role, opt) { const me = { pid: myPid, name, role }; saveMe(me); try { sessionStorage.removeItem('dm.newgm'); } catch (e) { } enter(me, opt); }

  document.addEventListener('submit', async e => {
    const f = e.target.closest('[data-gate]'); if (!f) return;
    e.preventDefault();
    if (f.dataset.gate === 'joinform') {
      const code = (f.code.value || '').trim().toLowerCase().replace(/^.*#/, '').replace(/\s+/g, '-');
      if (!/^[a-z0-9-]{3,40}(~\d)?$/.test(code)) { App.toast('Masa kodu geçersiz.', 'err'); return; }
      if (location.hash.slice(1) === code) location.reload(); else location.hash = code; return;
    }
    if (f.dataset.gate !== 'join' || f.dataset.busy) return;
    f.dataset.busy = '1'; try { await submitJoin(f, e.submitter); } finally { delete f.dataset.busy; }
  });
  async function submitJoin(f, sub) {
    // Şifre kutusunda Enter'a basan GM girişi istiyordur; ad kutusunda basan oyuncudur.
    const wantGM = isNewGM(), role = wantGM || (sub && sub.value === 'gm') || (f.pw && f.pw.value && document.activeElement === f.pw) ? 'gm' : 'player';
    const name = readName(f);
    if (!name) { err(f, 'Önce adını yaz.'); f.name.focus(); return; }
    if (!wantGM) await waitSync(f, role === 'gm' ? 16000 : 11000);
    if (role === 'gm' && App.pwOK) {
      const pw = (f.pw && f.pw.value) || '', bad = t => { err(f, t); f.pw && f.pw.focus(); };
      if (S.meta.gk) { if (!pw) return bad('GM şifresini yaz.'); if (!await App.checkGk(pw, S.meta.gk)) return bad('GM şifresi yanlış.'); }
      else {
        if (!wantGM && !App.synced) return bad('Masaya bağlanılamadı. İnternetini kontrol edip tekrar dene.');
        if (pw.length < 4) return bad(wantGM ? 'Bir GM şifresi belirle (en az 4 karakter).' : 'Bu masada henüz GM şifresi yok. Buraya yeni bir şifre yaz (en az 4 karakter), bundan sonra onunla girersin.');
        S.meta = Object.assign(deep(S.meta), { gk: await App.makeGk(pw), v: (S.meta.v || 0) + 1 });
      }
    }
    if (wantGM) { const t = $('[name=title]', f).value.trim().slice(0, 40); if (t) S.meta = Object.assign(deep(S.meta), { title: t, v: (S.meta.v || 0) + 1 }); }
    if (role === 'gm') return join(name, role);
    // Bu cihazın masada aynı adla karakteri varsa doğrudan ona döner. Ad farklıysa sorulur: ortak cihazda başkası girmiş olabilir.
    const all = Object.values(S.chars).filter(c => !c.npc), here = c => c.owner === myPid;
    if (all.some(c => here(c) && low(c.ownerName) === low(name))) return join(name, role);
    // Aynı adla oynayan biri varsa sor: çoğunlukla aynı kişi başka cihazdan gelmiştir.
    const same = all.filter(c => here(c) || low(c.ownerName) === low(name)).sort((a, b) => isBusy(a) - isBusy(b));
    if (!same.length) return join(name, role, { fresh: App.synced });
    const v = await App.dialog(`<form method="dialog" class="dlg choose"><h3>${same.some(here) ? 'Merhaba' : 'Tekrar hoş geldin'} ${esc(name)}</h3><p>${same.some(here) ? 'Bu cihazda' : 'Masada bu adla'} oynanan ${same.length > 1 ? 'karakterler' : 'bir karakter'} var. Seninse dokun, kaldığın yerden devam et.</p>
      <div class="ccs">${same.map(c => card(c, `value="c:${c.id}"`)).join('')}</div>
      <div class="btnrow end"><button class="btn" value="">Geri</button><button class="btn" value="new">Bu ben değilim, yeni karakter</button></div></form>`);
    if (v === 'new') return join(name, role, { fresh: true, drop: true });
    if (v.startsWith('c:')) await claimFromGate(v.slice(2), name);
  }
  async function claimFromGate(id, name) {
    const c = S.chars[id]; if (!c) return App.toast('Bu karakter artık masada değil.', 'err');
    const sure = isBusy(c); if (sure && !await sureBusy(c)) return;
    if (!name) name = (await App.prompt('Adın ne?', 'Masadakiler seni bu adla görür', c.ownerName || '')) || '';
    name = name.trim().replace(/\s+/g, ' ').slice(0, 24); if (!name) return;
    join(name, 'player', { claim: id, sure });
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-gate]'); if (!b || b.tagName === 'FORM') return;
    const room = b.dataset.room;
    switch (b.dataset.gate) {
      case 'new': { const r = randomRoom(); try { sessionStorage.setItem('dm.newgm', r); } catch (x) { } location.hash = r; break; }
      case 'make': try { sessionStorage.setItem('dm.newgm', S.room); } catch (x) { } showJoin(); break;
      case 'open': location.hash = room; break;
      case 'home': try { sessionStorage.removeItem('dm.newgm'); } catch (x) { } location.hash = ''; break;
      case 'forget': {
        if (!await App.confirm('Listeden kaldır?', 'Bu cihaz o masadaki adını unutur. Masa ve karakterin silinmez; linkle ya da kodla yine girebilirsin.', 'Kaldır')) break;
        putRooms(rooms().filter(r => r.room !== room)); await forgetMe(room); showLanding(); break;
      }
      case 'claim': {
        const f = $('#gate form[data-gate=join]'), c = S.chars[b.dataset.id]; if (!f || !c || f.dataset.busy) break;
        f.dataset.busy = '1';
        // Ad kutusu boşsa karakterin son oyuncusunun adı kullanılır.
        try { await waitSync(f, 11000); await claimFromGate(b.dataset.id, readName(f) || c.ownerName); } finally { delete f.dataset.busy; }
        break;
      }
    }
  });

  // ---------- Kimliğim, çıkış ----------
  Ses.menu = async function () {
    const gm = App.isGM(), row = (v, ic, t, d) => `<button value="${v}" class="mrow">${App.ic(ic)}<span><b>${t}</b><small>${d}</small></span></button>`;
    const v = await App.dialog(`<form method="dialog" class="dlg menu"><h3>${esc(S.me.name)}</h3>
      ${gm ? '' : row('pick', 'u-party', 'Karakter değiştir', 'Boştaki bir karaktere geç ya da yenisini kur')}
      ${row('name', 'u-feather', 'Adını değiştir', 'Masadakiler seni bu adla görür')}
      ${wake.ok ? row('wake', 'u-eye', 'Ekran açık kalsın: ' + (wakeOn() ? 'açık' : 'kapalı'), 'Oyun sırasında telefon kendi kendine kilitlenmez') : ''}
      ${gm ? row('player', 'u-dice', 'Oyuncu olarak gir', 'GM ekranından çıkarsın; dönmek için GM şifresi gerekir') : row('gm', 'u-crown', 'GM olarak gir', 'Yalnızca oyunu yöneten kişi için, şifre ister')}
      ${row('out', 'u-lock', 'Masadan çık', 'Ana sayfaya döner; her şey olduğu gibi kalır')}
      <div class="btnrow end"><button value="" class="btn">Kapat</button></div></form>`);
    if (v === 'pick') Ses.choose();
    if (v === 'name') rename();
    if (v === 'wake') { LS.set('dm.wake', wakeOn() ? '0' : '1'); awake(); App.toast(wakeOn() ? 'Oyun açıkken ekran kapanmayacak.' : 'Ekran normal süresinde kapanacak.'); }
    if (v === 'gm') becomeGM();
    if (v === 'player') { saveMe(Object.assign({}, S.me, { role: 'player' })); reload(); }
    if (v === 'out') Ses.leave();
  };
  async function rename() {
    const n = ((await App.prompt('Adını değiştir', 'Yeni adın', S.me.name)) || '').trim().replace(/\s+/g, ' ').slice(0, 24); if (!n || n === S.me.name) return;
    S.me.name = n; saveMe(S.me); I.announce(); App.myChars().forEach(c => { const x = deep(c); x.ownerName = n; App.setChar(x, true); });
    Ses.remember(); App.render(); App.toast('Artık adın ' + n + '.');
  }
  const reload = () => { App.save.now(); setTimeout(() => location.reload(), 350); };
  // Oyuncuyken GM'e geç: şifre doğruysa bu cihaz GM olarak kaydedilir.
  async function becomeGM() {
    const gk = S.meta.gk;
    if (App.pwOK) {
      const pw = await App.askGmPassword('GM olarak gir', gk ? 'Bu masanın GM şifresini yaz.' : 'Bu masada henüz GM şifresi yok. Bir şifre belirle (en az 4 karakter); bundan sonra GM girişi bu şifreyle olur.', 'GM olarak gir');
      if (pw === null) return;
      if (gk ? !await App.checkGk(pw, gk) : pw.length < 4) return App.toast(gk ? 'Şifre yanlış.' : 'Şifre en az 4 karakter olmalı.', 'err');
      if (!gk) { const m = deep(S.meta); m.gk = await App.makeGk(pw); App.setMeta(m, true); }
    }
    saveMe(Object.assign({}, S.me, { role: 'gm' })); reload();
  }
  Ses.release = function () { App.myChars().forEach(c => { const x = deep(c); x.owner = null; App.setChar(x, true); }); };
  Ses.leave = async function () {
    const gm = App.isGM(), has = App.myChars().length;
    const v = await App.dialog(`<form method="dialog" class="dlg"><h3>Masadan çık</h3><p>${gm ? 'Masa ve bütün karakterler olduğu gibi kalır.' : 'Karakterin masada durur.'} Ana sayfadaki "Son masaların" listesinden tek dokunuşla geri dönersin.</p>
      <div class="btnrow col"><button class="btn primary" value="out">Çık</button>${!gm && has ? '<button class="btn" value="free">Çık ve karakterimi başkasına bırak</button>' : ''}<button class="btn" value="forget">Çık ve bu cihaz beni unutsun (ortak bilgisayar)</button><button class="btn ghost" value="">Vazgeç</button></div></form>`);
    if (!v) return;
    if (v === 'free') Ses.release();
    Ses.remember(); I.off(); await App.save.now(); // kayıt "Son masalar"ı da yazar; unutma işi ondan sonra gelmeli
    if (v === 'forget') { S.gone = true; putRooms(rooms().filter(r => r.room !== S.room)); LS.del('dm.lastName'); }
    if (v === 'forget' || v === 'free') await forgetMe(S.room);
    S.leaving = true; setTimeout(() => { location.hash = ''; }, 400);
  };

  // ---------- Otomatik yedekler (yalnızca GM'in tarayıcısında) ----------
  // Masa ayrıca sunucuda ve herkesin cihazında durur; bu yedekler "yanlışlıkla sildim" durumları için.
  Ses.backups = []; Ses.trash = [];
  let bakSig = '';
  const bk = () => 'bak:' + S.room;
  const sig = () => JSON.stringify([S.meta.v, S.init.v, S.scenes.length, (S.gnotes || '').length, Object.values(S.chars).map(c => c.id + c.v), Object.values(S.toks).map(t => t.id + t.v)]);
  const imgsOf = b => { const s = new Set(); if (b.meta && b.meta.map && b.meta.map.img) s.add(b.meta.map.img); if (b.meta && b.meta.hand && b.meta.hand.img) s.add(b.meta.hand.img); Object.values(b.toks || {}).forEach(t => t.img && s.add(t.img)); Object.values(b.chars || {}).forEach(c => c.avatar && c.avatar.img && s.add(c.avatar.img)); (b.scenes || []).forEach(x => x.map && x.map.img && s.add(x.map.img)); return s; };
  Ses.keepsImg = id => Ses.backups.some(b => imgsOf(b).has(id)) || Ses.trash.some(x => x.c.avatar && x.c.avatar.img === id);
  async function loadBackups() { const b = await IDB.get(bk()), t = await IDB.get('trash:' + S.room); Ses.backups = Array.isArray(b) ? b : []; Ses.trash = Array.isArray(t) ? t : []; }
  async function loadGM(d) {
    const n = App.gmEdit, g = await IDB.get('gm:' + S.room), x = g || d || {}; if (n !== App.gmEdit) return false; // okurken yazıldıysa eldeki yenidir
    const scenes = Array.isArray(x.scenes) ? x.scenes : [], gnotes = typeof x.gnotes === 'string' ? x.gnotes : '', diff = JSON.stringify([scenes, gnotes]) !== JSON.stringify([S.scenes, S.gnotes || '']);
    S.scenes = scenes; S.gnotes = gnotes; if (!g && d && (scenes.length || gnotes)) App.saveGM(); return diff;
  }
  // Aynı masa iki sekmede açıksa birinde yapılan sahne, not ve yedek diğerine de geçer.
  let chan = null, pullT = 0;
  Ses.tell = () => { try { chan && chan.postMessage(1); } catch (e) { } };
  async function pull() {
    if (!S.room) return; const diff = await loadGM(); await loadBackups(); if (!diff || !S.me || !App.isGM()) return;
    App.GM && App.GM.render && App.GM.render(); $$('[data-gmtin="notes"]').forEach(a => { if (a.value !== S.gnotes) a.value = S.gnotes; });
  }
  function syncTabs() {
    try { chan = new BroadcastChannel(NS + 'dm.' + S.room); chan.onmessage = () => { clearTimeout(pullT); pullT = setTimeout(pull, 150); }; } catch (e) { }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
  }
  Ses.pull = pull;
  Ses.backup = function (why) {
    if (!App.isGM() || (!Object.keys(S.chars).length && !Object.keys(S.toks).length && !S.meta.map && !S.scenes.length)) return false;
    const s = sig(); if (s === bakSig) return false; bakSig = s;
    const meta = deep(S.meta); delete meta.gk;
    const before = new Set(Ses.backups.flatMap(b => [...imgsOf(b)]));
    Ses.backups.unshift({ id: uid('b'), ts: Date.now(), why: why || '', meta, toks: deep(S.toks), chars: deep(S.chars), init: deep(S.init), scenes: deep(S.scenes), gnotes: S.gnotes || '', log: S.log.slice(-30) });
    // Son 6 yedek + her saatten bir tane, en çok 16.
    const keep = [], hours = new Set(); Ses.backups.forEach((b, i) => { const h = Math.floor(b.ts / 3600000); if (i < 6 || b.why && i < 12 || !hours.has(h)) keep.push(b); hours.add(h); }); Ses.backups = keep.slice(0, 16);
    IDB.set(bk(), Ses.backups).then(Ses.tell); setTimeout(() => S.me && App.GM && App.GM.render && App.GM.render(), 0);
    // Artık hiçbir yerde kullanılmayan görselleri diskten temizle.
    const live = new Set([...App.refImgs(), ...App.sceneImgs()]); before.forEach(id => { if (!live.has(id) && !Ses.keepsImg(id)) IDB.del('img:' + id); });
    return true;
  };
  setInterval(() => { if (S.me && App.isGM()) Ses.backup(); }, 240000);
  Ses.restore = async function (id) {
    const b = Ses.backups.find(x => x.id === id); if (!b) return;
    if (!await App.confirm('Bu yedeğe dönülsün mü?', `${when(b.ts)} hali geri gelir: harita, karakterler, tokenlar ve sahneler. Karakterlerin kimde olduğu değişmez, yedekten sonra eklenen karakterler de kalır. Şu anki hal önce yedeklenir, vazgeçersen ona dönebilirsin.`, 'Bu yedeğe dön')) return;
    bakSig = ''; Ses.backup('geri yüklemeden önce');
    const imgs = {}; for (const i of imgsOf(b)) { const u = S.imgs[i] || await IDB.get('img:' + i); if (u) imgs[i] = u; }
    App.applyBackup(Object.assign(deep(b), { imgs, keep: true }));
  };
  Ses.toTrash = function (c) { if (!c) return; Ses.trash = [{ ts: Date.now(), c: deep(c) }, ...Ses.trash.filter(x => x.c.id !== c.id)].slice(0, 20); IDB.set('trash:' + S.room, Ses.trash).then(Ses.tell); };
  Ses.untrash = function (id) {
    const x = Ses.trash.find(t => t.c.id === id); if (!x) return;
    const c = App.fixChar(deep(x.c)); c.v = Math.max(c.v || 0, S.dead['c/' + id] || 0) + 1; delete S.dead['c/' + id];
    if (c.avatar && c.avatar.img && S.imgs[c.avatar.img]) App.publishImg(c.avatar.img);
    Ses.trash = Ses.trash.filter(t => t !== x); IDB.set('trash:' + S.room, Ses.trash).then(Ses.tell); App.setChar(c); App.toast(c.name + ' geri geldi.');
  };
  const when = ts => { const d = new Date(ts), t = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? 'Bugün ' + t : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' ' + t; };
  Ses.when = when;
  Ses.backupHTML = () => `<details class="more baks"><summary>Otomatik yedekler (${Ses.backups.length})</summary><p class="muted small">Oyun açıkken birkaç dakikada bir, silme gibi büyük işlerden önce de kendiliğinden alınır. Yalnızca bu tarayıcıda durur.</p>
      ${Ses.backups.length ? `<ul class="baklist">${Ses.backups.map(b => `<li><span><b>${when(b.ts)}</b><small>${Object.keys(b.chars).length} karakter, ${Object.keys(b.toks).length} token${b.meta.map && b.meta.map.name ? ', ' + esc(b.meta.map.name) : ''}${b.why ? ' · ' + esc(b.why) : ''}</small></span><button class="btn small" data-ses="restore" data-id="${b.id}">Geri dön</button></li>`).join('')}</ul>` : '<p class="empty small">Henüz yedek yok.</p>'}
      <button class="btn small" data-ses="bak">Şimdi yedekle</button></details>
    ${Ses.trash.length ? `<details class="more baks"><summary>Silinen karakterler (${Ses.trash.length})</summary><ul class="baklist">${Ses.trash.map(x => `<li><span><b>${esc(x.c.name || 'İsimsiz')}</b><small>${esc(kindOf(x.c))} ${+x.c.level || 1} · ${when(x.ts)} silindi</small></span><button class="btn small" data-ses="untrash" data-id="${esc(x.c.id)}">Geri getir</button></li>`).join('')}</ul></details>` : ''}`;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ses]'); if (!b) return;
    switch (b.dataset.ses) {
      case 'restore': Ses.restore(b.dataset.id); break;
      case 'untrash': Ses.untrash(b.dataset.id); break;
      case 'bak': App.toast(Ses.backup('elle') ? 'Yedek alındı.' : 'Son yedekten beri değişen bir şey yok.'); App.GM && App.GM.render(); break;
      case 'retry': Net.retry && Net.retry(); break;
      case 'other': toOther(); break;
      case 'pick': Ses.choose(); break;
    }
  });

  // ---------- Karakter taslağı ve eski karakterler ----------
  let draftT = 0;
  Ses.saveDraft = d => { clearTimeout(draftT); draftT = setTimeout(() => IDB.set('draft:' + S.room, Object.assign({ ts: Date.now() }, d)), 400); };
  Ses.dropDraft = () => { clearTimeout(draftT); return IDB.del('draft:' + S.room); };
  Ses.draft = async () => { const d = await IDB.get('draft:' + S.room); return d && d.W && Date.now() - (d.ts || 0) < 21 * 86400000 ? d : null; };
  // Bu cihazda oynadığın karakterler: başka bir masaya da getirebilirsin.
  let libT = 0, libSig = '';
  Ses.keepMine = function () {
    if (!S.me || App.isGM()) return;
    clearTimeout(libT); libT = setTimeout(async () => {
      const mine = App.myChars(), s = JSON.stringify(mine.map(c => [c.id, c.v])); if (!mine.length || s === libSig) return; libSig = s;
      const lib = (await IDB.get('lib')) || {};
      mine.forEach(c => { lib[c.id] = { c: deep(c), room: S.room, title: S.meta.title || '', ts: Date.now(), img: (c.avatar && c.avatar.img && S.imgs[c.avatar.img]) || '' }; });
      const l = Object.entries(lib).sort((a, b) => b[1].ts - a[1].ts).slice(0, 30); IDB.set('lib', Object.fromEntries(l));
    }, 2500);
  };
  Ses.library = async () => Object.values((await IDB.get('lib')) || {}).filter(x => x && x.c && x.room !== S.room).sort((a, b) => b.ts - a.ts);

  // ---------- Bağlantı çubuğu ----------
  let downAt = 0, barT = 0, shown = false;
  function onConn(s) {
    if (s === 'online') { downAt = 0; clearInterval(barT); barT = 0; if (shown) { shown = false; bar(''); if (S.me) App.toast('Tekrar bağlandın.'); } return; }
    if (!downAt) downAt = Date.now();
    if (!barT) barT = setInterval(tick, 1000);
  }
  function tick() {
    const s = Math.round((Date.now() - downAt) / 1000); if (!downAt || !S.me || s < 6) return;
    shown = true;
    bar(`<span><b>Bağlantı yok.</b> Yaptıkların bu cihazda duruyor, bağlanınca kendiliğinden gönderilir.${s > 25 ? ` ${App.isGM() ? 'Uzun sürerse yedek sunucuya geç; oyuncular da peşinden gelir.' : 'Uzun sürerse başka bir internet dene (ör. mobil veri).'}` : ''}</span><button class="btn small" data-ses="retry">Tekrar dene</button>${s > 25 && App.isGM() ? '<button class="btn small primary" data-ses="other">Yedek sunucuya geç</button>' : ''}`);
  }
  function bar(html) { const n = $('#netbar'); if (!n) return; n.hidden = !html; App.setHTML(n, html); }

  // GM yedek sunucuya geçtiyse oyuncuların cihazı onu orada arar ve peşinden gider.
  const other = () => (S.broker + 1) % Net.BROKERS.length;
  function toOther() { App.save.now(); const t = tag(S.room, other()); setTimeout(() => { location.hash = t; }, 250); }
  Ses.toOther = toOther;
  let probes = 0, gmGone = 0;
  setInterval(async () => {
    if (!S.room || document.hidden || !Net.probe || (S.me && App.isGM()) || isNewGM() || S.leaving) return;
    const gmOn = Net.status === 'online' && Object.values(S.pres).some(p => p.role === 'gm' && App.isOn(p));
    if (gmOn) { gmGone = 0; probes = 0; return; }
    gmGone++; if (gmGone < 2 || probes >= 20 || (gmGone > 6 && gmGone % 4)) return;
    probes++;
    if (await Net.probe(other())) { App.toast('GM yedek sunucuda, oraya geçiliyor.'); toOther(); }
  }, 12000);

  // ---------- Ekran açık kalsın ----------
  const wake = { ok: !!(navigator.wakeLock && navigator.wakeLock.request), lock: null };
  const wakeOn = () => LS.get('dm.wake') !== '0';
  async function awake() {
    if (!wake.ok || !S.me) return;
    try {
      if (!wakeOn() || document.hidden) { if (wake.lock) { await wake.lock.release(); wake.lock = null; } return; }
      if (!wake.lock || wake.lock.released) wake.lock = await navigator.wakeLock.request('screen');
    } catch (e) { }
  }
  document.addEventListener('visibilitychange', awake);
  document.addEventListener('pointerdown', () => { if (!wake.lock || wake.lock.released) awake(); }, { passive: true });

  // ---------- Çevrimdışı açılabilsin ----------
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !/[?&]nonet=1/.test(location.search)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));

  addEventListener('hashchange', () => location.reload());
  addEventListener('DOMContentLoaded', boot);
})();
