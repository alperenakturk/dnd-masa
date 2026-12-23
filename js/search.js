/* Her yerden arama: kural, GM rehberi, canavar, harita, ses, eşya, büyü ve sitedeki işler tek kutuda.
   Ctrl/Cmd+K ya da "/" ile, telefonda üstteki büyüteçle açılır. */
(function () {
  const App = window.App, D = window.D;
  const { $, $$, esc } = App;
  const S = App.S, Se = App.Search = {};
  const norm = s => App.Guide.norm(s);

  // ---------- Eşleştirme ----------
  // Yazım hatası, ek ("hasarı" → "hasar") ve eş anlamlı kelimeleri de bulur.
  const SFX = /(lar[iı]?|ler[iı]?|lari?n?|leri?n?|n[iu]n|[iu]n|d[ae]n?|t[ae]n?|y[ae]|n[ae]|m[ae]k?|s[iu]|y[iu]|[iuae])$/;
  const stem = w => { let x = w; for (let i = 0; i < 2 && x.length > 4; i++) { const y = x.replace(SFX, ''); if (y.length < 3 || y === x) break; x = y; } return x; };
  function dist1(a, b, max) { // sınırlı düzenleme uzaklığı
    if (Math.abs(a.length - b.length) > max) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const q = [i]; let m = i; for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); m = Math.min(m, q[j]); } if (m > max) return 9; p = q; } return p[b.length];
  }
  const syn = w => { const o = D.SYN || {}, l = Object.prototype.hasOwnProperty.call(o, w) ? o[w] : []; return Array.isArray(l) ? l.map(norm) : []; };
  function hit(x, w) {
    const n = x.nn, t = x.t, i = n.indexOf(w);
    if (n === w) return 100; if (i === 0) return 60; if (i > 0) return n[i - 1] === ' ' || n[i - 1] === '(' ? 42 : 24;
    if (x.tg && (' ' + x.tg).includes(' ' + w)) return 30; if ((' ' + t).includes(' ' + w)) return 9; return w.length > 2 && t.includes(w) ? 4 : 0;
  }
  // Tek başına bir şey anlatmayan kelimeler ("hasarı nasıl atarım" → hasar, atarım)
  const STOP = new Set('ne nasil neden nicin niye bir bu su o ve ile icin mi mu kac var yok olur olursa eder ederim yaparim yapilir yapmali yapayim lazim gibi ben sen biz bana sana da de ki'.split(' '));
  Se.rank = function (L, q) {
    q = norm(String(q || '').trim()).slice(0, 80); let words = q.split(/[\s,.;:!?]+/).filter(Boolean).slice(0, 8); if (!words.length) return L;
    const core = words.filter(w => !STOP.has(w)), extra = core.length ? words.filter(w => STOP.has(w)) : []; if (core.length) words = core;
    // Kök, bir de yumuşamanın geri alınmışı: müziği → müzik, kitabı → kitap, kanadı → kanat, ağacı → ağaç.
    const HARD = { g: 'k', b: 'p', d: 't' };
    const roots = w => { const st = stem(w); if (st === w) return []; const e = st.slice(-1), r = [st]; if (HARD[e]) r.unshift(st.slice(0, -1) + HARD[e]); return r; };
    const vars = words.map(w => { const rs = roots(w); return [[w, 1], ...rs.map(r => [r, .7]), ...[w, ...rs].flatMap(syn).map(v => [v, .6])]; });
    const run = need => { const out = []; for (const x of L) { let sc = 0, ok = 0; for (const v of vars) { let b = 0; for (const [w, k] of v) b = Math.max(b, hit(x, w) * k); if (b) { ok++; sc += b; } } if (ok >= need) { if (words.length > 1 && x.nn.includes(q)) sc += 60; for (const w of extra) if ((' ' + x.nn).includes(' ' + w + ' ')) sc += 45; out.push([sc + ok * 40 + (x.up || 0), x]); } } return out; };
    let r = run(words.length);
    if (!r.length && words.length > 1) r = run(Math.ceil(words.length / 2)); // kelimelerin çoğu geçsin yeter
    if (!r.length) r = L.map(x => { const nw = x.nn.split(/[^a-z0-9]+/), ws = nw.concat((x.tg || '').split(/[^a-z0-9]+/)); let s = 0; words.forEach(w => { if (w.length < 4) return; const m = w.length > 6 ? 2 : 1; const d = Math.min(9, ...ws.map(y => (y.length > 2 ? Math.min(dist1(w, y, m), y.length > w.length ? dist1(w, y.slice(0, w.length), m) : 9) : 9))); if (d <= m) s += 10 - d + (nw.some(y => y.length > 2 && dist1(w, y, m) <= m) ? 8 : 0); }); return [s, x]; }).filter(y => y[0]);
    return r.sort((a, b) => b[0] - a[0] || a[1].n.length - b[1].n.length).map(y => y[1]);
  };

  // ---------- Neler aranır ----------
  const act = (n, sub, tg, ic, run, only) => ({ kind: 'act', n, sub, tg: norm(tg), nn: norm(n), t: norm(n + ' ' + sub + ' ' + tg), ic, run, only, up: 14 });
  const tab = t => () => App.showTab(t);
  const click = (t, sel) => () => { App.showTab(t); setTimeout(() => { const e = $(sel); if (e) { e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); } }, 60); };
  const sec = (t, id) => () => { App.showTab(t); const go = () => { const e = $(`#tab-${t} [data-sec="${id}"]`); if (e) e.scrollIntoView({ block: 'start' }); }; [60, 350].forEach(ms => setTimeout(go, ms)); };
  // Uzun sekmelerin başındaki "şuraya git" düğmeleri: data-jump="sekme:bölüm"
  document.addEventListener('click', e => { const b = e.target.closest('[data-jump]'); if (b) sec(...b.dataset.jump.split(':'))(); });
  const ACTS = [
    act('Oyuncu davet et', 'Link ve karekod', 'davet link karekod qr paylas gonder oyuncu cagir', 'u-party', sec('gm', 'invite'), 'gm'),
    act('Harita seç', 'Hazır haritalar', 'harita sahne zemin map battlemap', 'u-map', sec('scene', 'maps'), 'gm'),
    act('Kendi haritanı yükle', 'Resimden harita', 'harita yukle resim upload kare grid', 'u-map', sec('scene', 'map'), 'gm'),
    act('Perdeyi indir ya da kaldır', 'Oyuncular haritayı görmesin', 'perde gizle sakla hazirlik', 'u-lock', click('scene', '[data-gmin="curtain"]'), 'gm'),
    act('Savaş sisi', 'Yalnızca açtığın yerler görünür', 'sis fog kesif karanlik', 'u-fog', click('scene', '[data-gmin="fog"]'), 'gm'),
    act('Sahneyi kaydet ya da aç', 'Hazır sahnelerin', 'sahne kaydet yukle hazirlik', 'u-map', sec('scene', 'scenes'), 'gm'),
    act('Müzik ve ses aç', 'Müzik, ortam sesi, efekt', 'muzik ses sarki ortam efekt taverna yagmur', 'u-spell', sec('scene', 'music'), 'gm'),
    act('Bütün sesleri durdur', '', 'sus kapat muzik ses stop', 'u-lock', () => App.Music && App.Music.stopAll && App.Music.stopAll(), 'gm'),
    act('Canavar ekle', 'Hazır canavar listesi', 'canavar dusman yaratik monster ekle', 'u-monster', sec('mon', 'bestiary'), 'gm'),
    act('Kendi canavarını yaz', 'Listede olmayan NPC', 'npc ozel canavar', 'u-monster', sec('mon', 'npc'), 'gm'),
    act('Oyunculardan zar iste', 'Algı, kurtarma, inisiyatif', 'zar iste kontrol dc algi kurtarma', 'u-dice', sec('init', 'ask'), 'gm'),
    act('Savaş sırası', 'İnisiyatif', 'sira inisiyatif savas baslat tur', 'u-turn', sec('init', 'initsec'), 'gm'),
    act('Oyunculara yazı ya da resim göster', 'Mektup, ipucu, görsel', 'goster mektup ipucu resim el ilani handout fisilda', 'u-feather', () => App.GMT.handout(), 'gm'),
    act('Notlarım', 'Yalnızca sen görürsün', 'not notlar gizli yaz', 'u-feather', () => App.GMT.open('notes'), 'gm'),
    act('Üreteçler', 'İsim, dükkân, dedikodu, ganimet, tuzak', 'rastgele isim npc uret tuzak ganimet karsilasma dedikodu', 'u-dice', () => App.GMT.open('gen'), 'gm'),
    act('Hazır maceralar', 'Baştan sona yazılmış one-shotlar', 'macera one shot senaryo hikaye hazir', 'u-guide', () => App.GMT.open('os'), 'gm'),
    act('GM rehberi', 'Oyun yönetmeyi anlatan yazılar', 'gm nasil yonetirim rehber', 'u-guide', () => App.GMT.open('gm'), 'gm'),
    act('Yedek ve geri dönme', 'Otomatik yedekler, silinen karakterler', 'yedek geri yukle sildim kurtar kaydet', 'u-gear', sec('gm', 'save'), 'gm'),
    act('Oyuncu izinleri', 'Neyi görsünler, ne yapabilsinler', 'izin ayar gorsun tasisin', 'u-gear', sec('gm', 'set0'), 'gm'),
    act('Karakter seviyesi', 'Herkesin seviyesi', 'seviye level atla', 'u-gear', sec('gm', 'level'), 'gm'),
    act('GM şifresi', 'Şifre koy ya da değiştir', 'sifre parola', 'u-lock', sec('gm', 'gmpw'), 'gm'),
    act('Karakterim', 'Karakter kağıdı', 'karakter kagit sheet', 'u-party', tab('sheet'), 'player'),
    act('Çantam', 'Eşyaların', 'canta esya envanter', 'u-bag', () => App.quick('bag'), 'player'),
    act('Saldır', 'Silahların', 'saldiri vur silah', 'u-attack', () => App.quick('attack'), 'player'),
    act('Becerilerim', 'Algı, gizlilik, ikna…', 'beceri yetenek kontrol', 'u-skill', () => App.quick('skills'), 'player'),
    act('Canım ve dinlenme', 'Hasar, iyileşme, dinlenme', 'can hp dinlen iyiles', 'u-heart', () => App.quick('hp'), 'player'),
    act('Sıra ve grup', 'Kim ne zaman oynuyor', 'sira inisiyatif grup', 'u-turn', tab('init'), 'player'),
    act('Karakter değiştir', 'Boştaki bir karaktere geç', 'karakter degistir baska sec', 'u-party', () => App.Session.choose(), 'player'),
    act('Nasıl oynanır?', 'Kısa anlatım', 'yardim ogren basla tur', 'u-feather', () => App.tour(true)),
    act('Zar at', 'Zar tepsisi', 'zar d20 at', 'u-dice', () => (App.isGM() || !App.phone() ? App.showTab('dice') : App.quick('dice'))),
    act('Adını değiştir, masadan çık', 'Kimliğin ve çıkış', 'cik ad isim degistir cikis', 'u-lock', () => App.Session.menu())
  ];
  let base = null;
  function pool() {
    const gm = App.isGM(), M = App.Maps, Mu = App.Music;
    if (!base) {
      base = App.Guide.index().slice();
      const add = (kind, k, n, sub, x) => base.push(Object.assign({ kind, k, n, sub, nn: norm(n) }, x, { tg: norm(x.tags || ''), t: norm(n + ' ' + sub + ' ' + (x.tags || '')) }));
      Object.values(D.MON || {}).forEach(m => add('mon', m.k, m.n, `Zorluk ${App.crText(m.cr)}, ${m.ty}, ${m.hp} can`, { tags: m.en + ' canavar ' + m.ty, img: App.monIcon(m.ic, m.col), gm: 1 }));
      if (M && M.index) M.index().forEach(e => { const p = e.kind === 'file' ? M.FILES[e.i] : M.PRESETS[e.i], g = (M.CATS || []).find(c => c[0] === e.group); add('map', (e.kind === 'file' ? 'f' : 'p') + e.i, e.kind === 'file' ? p.name : p[0], 'Harita' + (g ? ', ' + g[1] : ''), { tags: 'harita ' + (e.tags || ''), ic: 'u-map', gm: 1 }); });
      if (Mu && Mu.TRACKS) {
        const K = { music: 'Müzik', amb: 'Ortam sesi', sfx: 'Efekt' }, CN = Object.fromEntries(Mu.CATS || []); Mu.TRACKS.forEach(t => add('snd', t.id, t.n, (K[t.kind] || 'Ses') + (t.kind === 'music' && CN[t.cat] ? ' · ' + CN[t.cat] : ''), { tags: 'ses ' + (t.kind === 'music' ? 'muzik ' : t.kind === 'sfx' ? 'efekt ' : 'ortam ') + (CN[t.cat] || '') + ' ' + (t.tags || ''), ic: 'u-spell', gm: 1 }));
        const mx = Mu.MIXES || []; (Array.isArray(mx) ? mx : Object.entries(mx).map(([k, v]) => Object.assign({ k }, v))).forEach(m => add('snd', 'mix:' + (m.id || m.k), m.n, 'Hazır ortam', { tags: 'ses muzik ortam ' + (m.tags || ''), ic: 'u-spell', gm: 1, up: 6 }));
      }
      (D.ONESHOTS || []).forEach(o => add('os', o.k, o.n, 'Hazır macera' + (o.mood ? ', ' + o.mood : ''), { tags: 'macera one shot senaryo ' + (o.pitch || ''), ic: 'u-feather', gm: 1 }));
    }
    const chars = (gm ? Object.values(S.chars) : App.myChars()).map(c => ({ kind: 'chr', k: c.id, n: c.name || 'İsimsiz', sub: 'Karakter' + (gm ? ', ' + App.ownerLabel(c) : ''), nn: norm(c.name), tg: norm(c.ownerName), t: norm(c.name + ' ' + c.ownerName + ' karakter'), img: App.avatarURL(c), up: 20 }));
    return ACTS.filter(a => !a.only || (a.only === 'gm') === gm).concat(chars, base.filter(x => gm || !x.gm && x.kind !== 'gm' && !(x.kind === 'rule' && x.cat === 'gm')));
  }
  Se.pool = pool;

  // ---------- Pencere ----------
  const NAMES = { act: 'Git', chr: 'Karakter', gm: 'GM rehberi', site: 'Site yardımı', rule: 'Kural', mon: 'Canavar', map: 'Harita', snd: 'Ses', os: 'Macera', item: 'Eşya', spell: 'Büyü', species: 'Irk', class: 'Sınıf', cond: 'Durum' };
  const CH = { gm: [['all', 'Hepsi'], ['gm', 'GM rehberi'], ['rule', 'Kurallar'], ['mon', 'Canavarlar'], ['map', 'Haritalar'], ['snd', 'Sesler'], ['item', 'Eşyalar'], ['spell', 'Büyüler'], ['act', 'Sitede']], player: [['all', 'Hepsi'], ['rule', 'Kurallar'], ['spell', 'Büyüler'], ['item', 'Eşyalar'], ['site', 'Site yardımı'], ['class', 'Sınıflar'], ['species', 'Irklar'], ['cond', 'Durumlar']] };
  const HINT = { gm: ['kaç hasar versem', 'siper', 'ork', 'taverna', 'yağmur', 'oyuncu ölürse', 'tuzak'], player: ['sıramda ne yaparım', 'avantaj', 'ateş topu', 'iksir', 'dinlenme', 'bağlantı koptu'] };
  const F = { q: '', kind: 'all', sel: 0, L: [] };
  let host = null, last = null;
  function open(q) {
    if (!S.me) return;
    if (!host) { host = document.createElement('div'); host.id = 'finder'; host.hidden = true; document.body.appendChild(host); wire(); }
    last = document.activeElement; F.q = q || ''; F.kind = 'all'; F.sel = 0;
    const R0 = App.isGM() ? 'gm' : 'player';
    host.innerHTML = `<div class="fi" role="dialog" aria-modal="true" aria-label="Ara"><div class="fi-top"><input type="search" class="fi-q" placeholder="${App.isGM() ? 'Ne arıyorsun? Kural, canavar, harita, ses…' : 'Ne arıyorsun? Kural, büyü, eşya…'}" aria-label="Ara" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn ghost" data-fi="close">Kapat</button></div>
      <div class="fi-kinds">${CH[R0].map(([k, n]) => `<button class="chip ${k === 'all' ? 'on' : ''}" data-fi="kind" data-k="${k}">${n}</button>`).join('')}</div><div class="fi-list" role="listbox"></div></div>`;
    host.hidden = false; const i = $('.fi-q', host); i.value = F.q; draw(); i.focus();
  }
  App.find = open;
  const close = () => { if (!host || host.hidden) return; host.hidden = true; host.innerHTML = ''; if (last && last.isConnected) last.focus({ preventScroll: true }); };
  Se.close = close;
  Se.query = (q, kind) => { const P = pool().filter(x => !kind || kind === 'all' || x.kind === kind || (kind === 'gm' && x.kind === 'rule' && x.cat === 'gm') || (kind === 'act' && x.kind === 'site')); return q && q.trim() ? Se.rank(P, q) : P; };
  function draw() {
    const box = $('.fi-list', host), R0 = App.isGM() ? 'gm' : 'player', q = F.q.trim();
    if (!q && F.kind === 'all') {
      F.L = pool().filter(x => x.kind === 'act').slice(0, 10);
      box.innerHTML = `<p class="muted small fi-empty">Örneğin: ${HINT[R0].map(h => `<button class="linkbtn" data-fi="hint">${esc(h)}</button>`).join(' · ')}</p><h4>Hızlı git</h4>${rows()}`;
    } else {
      F.L = Se.query(q, F.kind).slice(0, 60);
      box.innerHTML = F.L.length ? rows() : `<p class="fi-empty">"${esc(q)}" için bir şey bulamadım. Daha kısa ya da başka bir kelime dene.</p>`;
    }
    F.sel = Math.min(F.sel, Math.max(0, F.L.length - 1)); mark();
  }
  const rows = () => F.L.map((x, i) => `<button class="fr" role="option" data-fi="go" data-i="${i}">${x.img ? `<img src="${x.img}" alt="" loading="lazy">` : App.ic(x.ic || 'u-guide')}<span><b>${esc(x.n)}</b><small>${esc(x.sub || '')}</small></span><em>${NAMES[x.kind] || ''}</em></button>`).join('');
  const mark = () => $$('.fr', host).forEach((b, i) => { b.classList.toggle('sel', i === F.sel); b.setAttribute('aria-selected', i === F.sel); if (i === F.sel) b.scrollIntoView({ block: 'nearest' }); });
  function go(x) {
    if (!x) return;
    if (x.kind === 'act') { close(); x.run(); }
    else if (x.kind === 'chr') { close(); S.ui.charId = x.k; App.showTab('sheet'); App.Sheet.render(); }
    else if (x.kind === 'mon') { close(); App.Bestiary.openAdd(x.k); }
    else if (x.kind === 'map') { close(); const i = +x.k.slice(1); (x.k[0] === 'f' ? App.Maps.openFile : App.Maps.open)(i); }
    else if (x.kind === 'snd') { if (x.k.startsWith('mix:') ? App.Music.playMix(x.k.slice(4)) : App.Music.playId(x.k)) App.toast(x.n + ' çalıyor.'); }
    else if (x.kind === 'os') { close(); App.GMT.open('os', x.k); }
    else App.info(x.kind, x.k); // bilgi penceresi aramanın üstünde açılır; kapatınca sonuçlar durur
  }
  function wire() {
    host.addEventListener('input', e => { if (e.target.matches('.fi-q')) { F.q = e.target.value; F.sel = 0; draw(); $('.fi-list', host).scrollTop = 0; } });
    host.addEventListener('click', e => {
      if (e.target === host) return close(); const b = e.target.closest('[data-fi]'); if (!b) return;
      switch (b.dataset.fi) {
        case 'close': close(); break;
        case 'kind': F.kind = b.dataset.k; F.sel = 0; $$('[data-fi=kind]', host).forEach(c => c.classList.toggle('on', c === b)); draw(); $('.fi-list', host).scrollTop = 0; break;
        case 'hint': F.q = b.textContent; $('.fi-q', host).value = F.q; F.sel = 0; draw(); break;
        case 'go': F.sel = +b.dataset.i; mark(); go(F.L[F.sel]); break;
      }
    });
    host.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); F.sel = Math.max(0, Math.min(F.L.length - 1, F.sel + (e.key === 'ArrowDown' ? 1 : -1))); mark(); }
      if (e.key === 'Enter' && e.target.matches('.fi-q')) { e.preventDefault(); go(F.L[F.sel]); }
    });
  }
  document.addEventListener('keydown', e => {
    if (!S.me || $('#dialog').open || (App.Wizard && App.Wizard.isOpen())) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
    if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) { e.preventDefault(); if (host && !host.hidden) close(); else open(); }
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-find]')) open(); });
})();
