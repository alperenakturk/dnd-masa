/* GM araçları (Rehber sekmesinde): GM rehberi, hazır maceralar, üreteçler, gizli notlar.
   Ayrıca: savaş zorluğu hesabı ve "oyunculara göster" kartı. İçerikler js/gm-data.js'te. */
(function () {
  const App = window.App, D = window.D, R = window.R;
  const { $, $$, esc, deep, uid } = App;
  const S = App.S, T = App.GMT = {};
  const any = a => a && a.length ? a[R.rnd(a.length) - 1] : '';
  const own = (o, k) => (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
  const TABS = [['ara', 'Ara'], ['gm', 'GM rehberi'], ['os', 'Hazır macera'], ['gen', 'Üreteçler'], ['notes', 'Notlarım']];
  const st = { tab: 'ara', cat: '', os: '', gen: 'npc', out: [] };
  let root = null;

  // ---------- Rehber sekmesi (GM) ----------
  const mount0 = App.Guide.mount;
  App.Guide.mount = function (el) {
    if (!App.isGM()) return mount0(el);
    if (!el || el.dataset.ready) return; el.dataset.ready = 1; root = el;
    el.innerHTML = `<div class="pane-pad"><h2>Rehber</h2><div class="gmtabs" role="tablist"></div>${TABS.map(([k]) => `<div class="gtb" data-gt="${k}" hidden></div>`).join('')}</div>`;
    App.Guide.build($('[data-gt="ara"]', el), {}); draw();
  };
  T.open = function (tab, id) { st.tab = tab; if (tab === 'os') st.os = id || ''; App.showTab('guide'); if (root) { draw(); root.scrollTop = 0; } };
  function draw() {
    if (!root) return;
    App.setHTML($('.gmtabs', root), TABS.map(([k, n]) => `<button class="chip ${st.tab === k ? 'on' : ''}" role="tab" aria-selected="${st.tab === k}" data-gmt="tab" data-v="${k}">${n}</button>`).join(''));
    $$('.gtb', root).forEach(b => { b.hidden = b.dataset.gt !== st.tab; });
    const b = $(`[data-gt="${st.tab}"]`, root);
    if (st.tab === 'gm') guide(b); if (st.tab === 'os') os(b); if (st.tab === 'gen') gen(b); if (st.tab === 'notes') notes(b);
  }

  // ---------- GM rehberi ----------
  const cats = () => [...(D.GM_CATS || []), ['kisa', 'Kısa hatırlatmalar']];
  const arts = c => (c === 'kisa' ? (D.RULES || []).filter(r => r.cat === 'gm') : (D.GMG || []).filter(r => r.cat === c));
  function guide(b) {
    const c = st.cat, one = l => `<ul class="gmarts">${l.map(r => `<li><button class="gmart" data-info="${D.RULES.includes(r) ? 'rule' : 'gm'}:${esc(r.k)}"><b>${esc(r.t)}</b><small>${esc(r.s)}</small></button></li>`).join('')}</ul>`;
    App.setHTML(b, `<p class="muted small">Oyun yönetmenin temelleri, kısa yazılar. Aradığını bulmak için üstteki büyüteci kullan (Ctrl/Cmd+K).</p>
      <button class="btn" data-find>Kelimeyle ara</button>
      ${cats().filter(([k]) => arts(k).length).map(([k, n]) => `<details class="more" ${c === k ? 'open' : ''}><summary><b>${esc(n)}</b> <small class="muted">${arts(k).length} yazı</small></summary>${one(arts(k))}</details>`).join('')}`);
  }

  // ---------- Hazır maceralar ----------
  const mapIx = n => (App.Maps.PRESETS || []).findIndex(p => p[0] === n);
  const monLine = m => (m || []).filter(([k]) => own(D.MON, k)).map(([k, n]) => `<button class="linkbtn" data-gmt="mon" data-v="${k}">${n > 1 ? n + ' ' : ''}${esc(D.MON[k].n)}</button>`).join(', ');
  const para = x => (Array.isArray(x) ? x : [x]).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
  const lootLine = l => (Array.isArray(l) ? l : [l]).map(x => (x && typeof x === 'object' ? (own(D.ITEMS, x.k) ? `<button class="linkbtn" data-info="item:${esc(x.k)}">${x.n > 1 ? x.n + ' ' : ''}${esc(D.ITEMS[x.k].n)}</button>` : '') : esc(x))).filter(Boolean).join(', ');
  function os(b) {
    const o = (D.ONESHOTS || []).find(x => x.k === st.os);
    if (!o) return App.setHTML(b, `<p class="muted small">Baştan sona yazılmış kısa maceralar. Haritası, canavarları ve müziği tek tuşla açılır.</p>${(D.ONESHOTS || []).map(x => `<button class="way" data-gmt="os" data-v="${x.k}"><b>${esc(x.n)}</b><small>${esc([x.mood, x.lvl ? 'seviye ' + x.lvl : '', x.time].filter(Boolean).join(' · '))}<br>${esc(x.pitch)}</small></button>`).join('')}`);
    App.setHTML(b, `<div class="osbox"><button class="btn small" data-gmt="os" data-v="">‹ Bütün maceralar</button><h2>${esc(o.n)}</h2><p class="muted small">${esc([o.mood, o.lvl ? 'seviye ' + o.lvl : '', o.time].filter(Boolean).join(' · '))}</p><p class="lead">${esc(o.pitch)}</p>
      <h4>Açılış</h4>${para(o.start)}
      ${o.scenes.map((s, i) => `<section class="scene"><h4>${i + 1}. ${esc(s.n)}</h4>${para(s.d)}${monLine(s.m) ? `<p class="small"><b>Canavarlar:</b> ${monLine(s.m)}</p>` : ''}
        <div class="btnrow">${s.map && mapIx(s.map) >= 0 ? `<button class="btn small" data-gmt="osmap" data-i="${i}">Haritayı aç</button>` : ''}${monLine(s.m) ? `<button class="btn small" data-gmt="osmon" data-i="${i}">Canavarları gizli ekle</button>` : ''}${s.music && musicFor(s.music) ? `<button class="btn small" data-gmt="osmus" data-i="${i}">Müziği aç</button>` : ''}</div></section>`).join('')}
      ${(o.npcs || []).length ? `<h4>Kişiler</h4>${o.npcs.map(n => `<p><b>${esc(n.n)}:</b> ${esc(n.d)}</p>`).join('')}` : ''}
      ${o.twist ? `<h4>Sürpriz</h4>${para(o.twist)}` : ''}${o.end ? `<h4>Bitiş</h4>${para(o.end)}` : ''}${o.loot ? `<h4>Ganimet</h4><p>${lootLine(o.loot)}</p>` : ''}
      <div class="btnrow"><button class="btn" data-gmt="osnote">Notlarıma kopyala</button></div></div>`);
  }
  const musicFor = m => { const l = App.Music && App.Music.TRACKS; if (!l) return null; const n = App.Guide.norm(m); return l.find(t => t.kind === 'music' && (t.cat === m || App.Guide.norm(t.cat) === n)) || l.find(t => t.kind === 'music' && App.Guide.norm(t.n + ' ' + (t.tags || '')).includes(n)) || null; };

  // ---------- Üreteçler ----------
  const G = () => D.GEN || {};
  const PL = { orman: 'Orman', zindan: 'Zindan', sehir: 'Şehir', magara: 'Mağara', yol: 'Yol', mezar: 'Mezarlık', kar: 'Kar', col: 'Çöl', deniz: 'Deniz' };
  const nm = () => { const n = G().npcName || {}; return (any(R.rnd(2) === 1 ? n.e : n.k) + ' ' + any(n.s)).trim(); };
  const GENS = {
    npc: ['Kişi', () => { const n = nm(); return { t: n, l: [['Huyu', any(G().npcTrait)], ['İstediği', any(G().npcWant)], ['Sırrı', any(G().npcSecret)]] }; }],
    name: ['İsim', () => ({ t: Array.from({ length: 5 }, nm).join(', ') })],
    shop: ['Dükkân, han', () => ({ t: any(G().shop) })],
    rumor: ['Dedikodu', () => ({ t: any(G().rumor) })],
    hook: ['Macera başlangıcı', () => ({ t: any(G().hook) })],
    twist: ['Sürpriz', () => ({ t: any(G().twist) })],
    room: ['Zindan odası', () => ({ t: any(G().room) })],
    trap: ['Tuzak', () => { const x = any(G().trap) || {}; return { t: x.n || '', l: [['Ne olur', x.d], ['Zorluk', x.dc ? 'DC ' + x.dc : ''], ['Hasar', x.dmg]] }; }],
    loot: ['Ganimet', () => { const p = R.partyLevel ? R.partyLevel() : lvl(), x = any((G().loot || {})[p]); return { t: 'Seviye ' + p + ' ganimeti', item: x }; }],
    enc: ['Karşılaşma', () => { const E = G().encounter || {}, k = st.place && E[st.place] ? st.place : any(Object.keys(E)), x = any(E[k]) || {}; return { t: x.n || '', p: x.d, m: x.m, sub: PL[k] || k }; }],
    weather: ['Hava', () => ({ t: any(G().weather) })]
  };
  const lvl = () => { const l = Object.values(S.chars).filter(c => !c.npc).map(c => +c.level || 1); return Math.max(1, Math.min(5, Math.round(l.reduce((a, b) => a + b, 0) / (l.length || 1)) || 1)); };
  const outText = o => [o.t, ...(o.l || []).filter(x => x[1]).map(x => x[0] + ': ' + x[1]), o.p || '', o.item ? (typeof o.item === 'object' ? (own(D.ITEMS, o.item.k) || { n: '' }).n : o.item) : ''].filter(Boolean).join('\n');
  function gen(b) {
    App.setHTML(b, `<p class="muted small">Oyuncular beklemediğin bir yere mi gitti? Dokun, hazır fikir gelsin.</p>
      <div class="chips">${Object.entries(GENS).map(([k, x]) => `<button class="chip ${st.gen === k ? 'on' : ''}" data-gmt="gen" data-v="${k}">${x[0]}</button>`).join('')}</div>
      ${st.gen === 'enc' ? `<label class="field">Nerede<select data-gmtin="place"><option value="">Fark etmez</option>${Object.keys(G().encounter || {}).map(k => `<option value="${k}" ${st.place === k ? 'selected' : ''}>${esc(PL[k] || k)}</option>`).join('')}</select></label>` : ''}
      ${st.out.length ? `<div class="btnrow"><button class="btn primary" data-gmt="again">Bir tane daha</button></div>` : ''}
      ${st.out.map((o, i) => `<div class="genout">${o.sub ? `<small class="muted">${esc(o.sub)}</small>` : ''}<p><b>${esc(o.t)}</b></p>${(o.l || []).filter(x => x[1]).map(x => `<p><i>${x[0]}:</i> ${esc(x[1])}</p>`).join('')}${o.p ? `<p>${esc(o.p)}</p>` : ''}${o.item ? `<p>${lootLine([o.item])}</p>` : ''}${monLine(o.m) ? `<p class="small">${monLine(o.m)}</p>` : ''}
        <div class="btnrow">${monLine(o.m) ? `<button class="btn small" data-gmt="outmon" data-i="${i}">Haritaya gizli ekle</button>` : ''}<button class="btn small" data-gmt="outnote" data-i="${i}">Notlarıma ekle</button></div></div>`).join('')}`);
  }
  const roll = () => { const o = GENS[st.gen][1](); st.out = [o, ...st.out].slice(0, 6); };

  // ---------- Notlar ----------
  // Yalnızca GM'in tarayıcısında ve yedek dosyasında durur; ağa hiç gönderilmez.
  function notes(b) {
    if (b.contains(document.activeElement)) return;
    App.setHTML(b, `<p class="muted small">Yalnızca sen görürsün, kendiliğinden kaydedilir.</p><textarea class="notes" rows="16" data-gmtin="notes" aria-label="GM notları" placeholder="Plan, isimler, unutma dediklerin…"></textarea>`);
    $('textarea', b).value = S.gnotes || '';
  }
  T.note = function (t) { S.gnotes = ((S.gnotes || '').trim() + '\n\n' + t).trim().slice(0, 60000); App.saveGM(); const a = root && $('[data-gmtin="notes"]', root); if (a) a.value = S.gnotes; App.toast('Notlarına eklendi.'); };

  // Canavarları gizli ekle: GM yerleştirir, hazır olunca görünür yapar.
  function addHidden(m) {
    let n = 0; (m || []).forEach(([k, q]) => { if (!own(D.MON, k)) return; n += App.Bestiary.add(k, Math.max(1, Math.min(12, +q || 1)), false, true, true).length; });
    App.render(); App.showTab('board'); if (n) App.toast(n + ' canavar gizli eklendi. Hazır olunca görünür yap.');
  }

  // ---------- Savaş zorluğu ----------
  // 2024 kuralları: karakter başına XP bütçesi. Yalnızca listedeki canavarlar sayılır.
  T.difficulty = function () {
    if (!D.XPB) return ''; const pcs = Object.values(S.chars).filter(c => !c.npc); if (!pcs.length) return '';
    const mon = Object.values(S.toks).filter(t => t.kind === 'npc' && t.hp > 0), xp = mon.reduce((a, t) => a + ((App.getMon(t.mon) || {}).xp || 0), 0), un = mon.filter(t => !App.getMon(t.mon)).length; if (!xp) return '';
    const B = [0, 1, 2].map(i => pcs.reduce((a, c) => a + ((D.XPB[Math.max(1, Math.min(5, +c.level || 1))] || [0, 0, 0])[i]), 0));
    const w = xp <= B[0] * .5 ? ['Çok kolay', 'Isınma gibi, kimse zorlanmaz.'] : xp <= B[0] ? ['Kolay', 'Biraz can gider, tehlike az.'] : xp <= B[1] ? ['Orta', 'Dikkatli oynamazlarsa biri düşebilir.'] : xp <= B[2] ? ['Zor', 'Biri büyük ihtimalle düşer, iyi plan gerekir.'] : ['Çok tehlikeli', 'Grubun hepsi ölebilir. Birkaç canavarı çıkar ya da kaçış yolu bırak.'];
    return `<div class="diff"><span>Bu savaş: <b>${w[0]}</b></span><small class="muted">${w[1]} (${xp} XP; bu grup için kolay ${B[0]}, orta ${B[1]}, zor ${B[2]}${un ? '; ' + un + ' özel canavar sayılmadı' : ''})</small></div>`;
  };

  // ---------- Oyunculara göster ----------
  T.handout = async function () {
    const h = S.meta.hand, pcs = Object.values(S.chars).filter(c => !c.npc);
    const v = await App.dialog(`<form method="dialog" class="dlg handdlg"><h3>Oyunculara göster</h3><p class="muted small">Bir mektup, ipucu ya da resim. Oyuncuların ekranında kart olarak açılır.</p>
      ${h ? `<div class="note"><b>Şu an gösteriliyor:</b> ${esc(h.t || (h.x || 'resim').slice(0, 60))} <button class="btn small" value="off">Kaldır</button></div>` : ''}
      <label class="field">Başlık<input name="t" maxlength="60" placeholder="ör. Kapıdaki yazı"></label><label class="field">Yazı<textarea name="x" rows="5" maxlength="1500" placeholder="Oyuncuların okuyacağı metin"></textarea></label>
      <label class="field">Resim (istersen)<input type="file" name="img" accept="image/*"></label>
      <label class="field">Kime<select name="to"><option value="">Herkese</option>${pcs.map(c => `<option value="${c.id}">Yalnızca ${esc(c.name)}</option>`).join('')}</select></label>
      <div class="btnrow end"><button class="btn" value="">Vazgeç</button><button class="btn primary" value="yes">Göster</button></div></form>`);
    const m = deep(S.meta), old = h && h.img, f = $('#dialog form');
    if (v === 'off') { delete m.hand; App.setMeta(m); if (old) App.deleteImg(old); App.toast('Kart kaldırıldı.'); return; }
    if (v !== 'yes') return;
    const t = f.t.value.trim(), x = f.x.value.trim(), file = f.img.files[0], to = f.to.value; if (!t && !x && !file) return App.toast('Başlık, yazı ya da resim ekle.', 'err');
    let img = null; if (file) { try { img = App.addImg((await App.processImage(file, 1100, false, .78)).url); } catch (e) { return App.toast(e.message, 'err'); } }
    m.hand = { id: uid('h'), t, x, img, to }; m.v = S.meta.v; App.setMeta(m); if (old) App.deleteImg(old); App.toast(to ? S.chars[to].name + ' görüyor.' : 'Oyuncular görüyor.');
  };
  let seenHand = '';
  App.handForMe = () => { const h = S.meta.hand; return h && typeof h.id === 'string' && (!h.to || App.myChars().some(c => c.id === h.to)) ? h : null; };
  App.renderHand = function (force) {
    const box = $('#hand'), h = !App.isGM() && App.handForMe(); if (!box) return;
    if (force) seenHand = ''; if (!h || seenHand === h.id) { box.hidden = true; return; }
    const u = h.img ? App.img(h.img) : null;
    App.setHTML(box, `<div role="dialog" aria-label="GM'in gösterdiği">${h.t ? `<h2>${esc(h.t)}</h2>` : ''}${h.img ? (u ? `<img src="${u}" alt="">` : '<p class="muted small">Resim yükleniyor…</p>') : ''}${h.x ? `<p>${esc(h.x)}</p>` : ''}<button class="btn primary big" data-gmt="handok">Tamam</button></div>`); box.hidden = false;
  };

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-gmt]'); if (!b) return; const v = b.dataset.v, i = +b.dataset.i, o = (D.ONESHOTS || []).find(x => x.k === st.os);
    if (b.dataset.gmt === 'handok') { const h = App.handForMe(); seenHand = h ? h.id : ''; $('#hand').hidden = true; return; }
    if (!App.isGM()) return;
    switch (b.dataset.gmt) {
      case 'tab': st.tab = v; draw(); break;
      case 'os': st.os = v; draw(); root.scrollTop = 0; break;
      case 'mon': App.Bestiary.openAdd(v); break;
      case 'osmap': { const p = App.Maps.PRESETS[mapIx(o.scenes[i].map)]; if (S.meta.map && !await App.confirm('Haritayı değiştir?', 'Masadaki haritanın yerine "' + p[0] + '" gelecek. Önceki hal otomatik yedeklenir.', 'Değiştir')) break; App.Session.backup('"' + p[0] + '" açılmadan önce'); App.Maps.place(p[1], p[2], p[3], p[0]); break; }
      case 'osmon': addHidden(o.scenes[i].m); break;
      case 'osmus': { const t = musicFor(o.scenes[i].music); if (t) App.Music.playId(t.id); break; }
      case 'osnote': T.note([o.n, o.pitch, '', ...o.scenes.map((s, n) => `${n + 1}. ${s.n}: ${[].concat(s.d).join(' ')}`)].join('\n')); break;
      case 'gen': st.gen = v; st.out = []; roll(); draw(); break;
      case 'again': roll(); draw(); break;
      case 'outmon': addHidden(st.out[i].m); break;
      case 'outnote': T.note(outText(st.out[i])); break;
      case 'hand': T.handout(); break;
    }
  });
  const onIn = e => { const b = e.target.closest('[data-gmtin]'); if (!b || !App.isGM()) return; if (b.dataset.gmtin === 'notes') { S.gnotes = b.value.slice(0, 60000); App.saveGM(); } if (b.dataset.gmtin === 'place' && e.type === 'change') { st.place = b.value; roll(); draw(); } };
  document.addEventListener('input', onIn); document.addEventListener('change', onIn);
})();
