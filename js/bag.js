/* Çanta: üstündekiler, çantadakiler, giy/çıkar, kullan, ver. Eşya bilgisi D.ITEMS'ta. */
(function () {
  const App = window.App, D = window.D, R = window.R;
  const { esc, deep } = App;
  const S = App.S;
  const Bag = App.Bag = {};
  const item = k => (D.ITEMS && Object.prototype.hasOwnProperty.call(D.ITEMS, k) ? D.ITEMS[k] : null);
  Bag.item = item;
  Bag.canAdd = () => App.isGM() || !!App.opt('items');

  // ---------- Çanta işlemleri (karakter kopyası üzerinde) ----------
  Bag.put = function (c, k, q) {
    if (!item(k)) return c;
    const e = c.inv.find(x => x.k === k && !x.eq);
    if (e) e.q = Math.min(999, (+e.q || 1) + (q || 1)); else c.inv.push({ k, q: q || 1 });
    return c;
  };
  Bag.take = function (c, k, q) {
    const e = c.inv.find(x => x.k === k && !x.eq) || c.inv.find(x => x.k === k); if (!e) return false;
    e.q = (+e.q || 1) - (q || 1); if (e.q <= 0) c.inv.splice(c.inv.indexOf(e), 1);
    return true;
  };
  const shieldKey = c => (c.shield === true ? 'shield' : c.shield || '');
  Bag.worn = function (c) { // üstündekiler: [{k, slot}]
    const out = [];
    if (c.armor && c.armor !== 'none') out.push({ k: c.armor, slot: 'armor' });
    if (c.shield) out.push({ k: shieldKey(c), slot: 'shield' });
    (c.weapons || []).forEach(k => out.push({ k, slot: 'weapon' }));
    (c.inv || []).forEach(e => { if (e.eq) out.push({ k: e.k, slot: 'inv', q: e.q }); });
    return out;
  };
  Bag.canWear = it => !!(it && (it.a || it.w || it.slot || it.fx || it.att));
  Bag.equip = function (c, k) {
    const it = item(k); if (!it) return;
    if (it.a === 'shield') { Bag.take(c, k); if (c.shield) Bag.put(c, shieldKey(c)); c.shield = k === 'shield' ? true : k; }
    else if (it.a) { Bag.take(c, k); if (c.armor && c.armor !== 'none') Bag.put(c, c.armor); c.armor = k; c.mageArmor = false; }
    else if (it.w) { Bag.take(c, k); if (!(c.weapons || []).includes(k)) c.weapons = (c.weapons || []).concat(k); }
    else { const e = c.inv.find(x => x.k === k && !x.eq); if (!e) return; if ((+e.q || 1) > 1) { e.q--; c.inv.push({ k, q: 1, eq: 1 }); } else e.eq = 1; }
  };
  Bag.unequip = function (c, k, slot) {
    if (slot === 'armor') { Bag.put(c, c.armor); c.armor = 'none'; }
    else if (slot === 'shield') { Bag.put(c, shieldKey(c)); c.shield = false; }
    else if (slot === 'weapon') { c.weapons = c.weapons.filter(x => x !== k); Bag.put(c, k); }
    else { const e = c.inv.find(x => x.k === k && x.eq); if (e) { c.inv.splice(c.inv.indexOf(e), 1); Bag.put(c, k); } }
  };
  function useItem(c, k) {
    const it = item(k); if (!it || !it.use) return;
    const x = deep(c), u = it.use, o = R.compute(c), ctx = { mod: o.mod, lvl: o.lvl, pb: o.pb };
    if (u.consume && !Bag.take(x, k)) return App.toast('Bu eşya çantanda kalmamış.', 'err');
    const line = u.heal ? App.dmgLine('İyileşme', u.heal, ctx, 'heal') : u.roll ? App.dmgLine(u.label || 'Sonuç', u.roll, ctx, u.dt || null) : { k: 'Kullanıldı', total: '✦', detail: '' };
    if (u.heal) App.Sheet.applyHp(x, line.total);
    App.roll({ who: c.name, label: it.n, lines: [line], fx: u.heal ? 'heal' : FX.kindFor(u.dt), note: it.d });
    App.setChar(x);
  }

  // ---------- Çizim ----------
  const btn = (act, k, t, cls, slot) => `<button class="btn small ${cls || ''}" data-bag="${act}" data-k="${esc(k)}" ${slot ? `data-slot="${slot}"` : ''}>${t}</button>`;
  function row(k, q, action, sub) {
    const it = item(k); if (!it) return '';
    return `<li class="bi"><button class="bi-main" data-info="item:${esc(k)}"><img src="${App.monIcon(it.ic, it.col) || ''}" alt=""><span><b>${esc(it.n)}${q > 1 ? ' <i>×' + q + '</i>' : ''}</b><small>${esc(sub || it.d)}</small></span></button>${action}</li>`;
  }
  Bag.html = function (c, o, ed) {
    const worn = Bag.worn(c), inv = (c.inv || []).filter(e => !e.eq && item(e.k));
    const wt = [...worn.map(w => [w.k, 1]), ...inv.map(e => [e.k, +e.q || 1])].reduce((s, [k, q]) => s + ((item(k) || {}).wt || 0) * q, 0), cap = o.score.str * 7;
    const subOf = w => { const it = item(w.k) || {}; if (w.slot === 'weapon') { const a = o.attacks.find(x => x.k === w.k); return a ? `${R.sign(a.atk)} isabet, ${a.die}${a.dm ? R.sign(a.dm) : ''} ${D.DT[a.dt]}` : it.d; } if (w.slot === 'armor') return 'Zırh Sınıfın (AC): ' + o.ac; return it.d; };
    return `<h3 class="sec first">Üstünde</h3>
      ${worn.length ? `<ul class="baglist">${worn.map(w => row(w.k, 1, ed ? btn('off', w.k, w.slot === 'weapon' ? 'Bırak' : 'Çıkar', '', w.slot) : '', subOf(w))).join('')}</ul>` : '<p class="empty small">Üstünde ekipman yok.</p>'}
      ${o.itemFx && o.itemFx.length ? `<p class="muted small">Eşyalarından gelen: ${o.itemFx.map(x => esc(x.n) + ' ' + esc(x.text)).join(', ')}</p>` : ''}
      <h3 class="sec">Çantada</h3>
      ${inv.length ? `<ul class="baglist">${inv.map(e => { const it = item(e.k); return row(e.k, +e.q || 1, !ed ? '' : it.use ? btn('use', e.k, it.use.heal && it.cat === 'potion' ? 'İç' : 'Kullan', 'heal') : Bag.canWear(it) ? btn('on', e.k, it.w ? 'Eline al' : it.a ? 'Giy' : 'Tak') : ''); }).join('')}</ul>` : '<p class="empty small">Çantan boş.</p>'}
      ${ed ? `<div class="btnrow">${Bag.canAdd() ? `<button class="btn primary" data-bag="find">Eşya ara ve ekle</button>` : '<p class="muted small">Yeni eşyaları GM verir.</p>'}</div>` : ''}
      <div class="bagfoot"><label class="field">Altın<input type="number" inputmode="numeric" min="0" max="999999" data-sh-in="gold" value="${+c.gold || 0}" ${ed ? '' : 'disabled'}></label><p class="muted small">Yük: ${String(Math.round(wt * 10) / 10).replace('.', ',')} / ${cap} kg${wt > cap ? ' <b class="err">Fazla yüklüsün</b>' : ''}</p></div>
      <label class="field">Diğer eşyalar (yazı olarak)<textarea rows="3" data-sh-in="items" placeholder="Listede olmayan şeyler: gizemli mektup, eski anahtar…" ${ed ? '' : 'disabled'}>${esc(c.items)}</textarea></label>
      <details class="more"><summary>Elle ayar</summary>
        <label class="check"><input type="checkbox" data-sh-in="mageArmor" ${c.mageArmor ? 'checked' : ''} ${ed ? '' : 'disabled'}> Büyü Zırhı üstümde (AC 13 + ÇEV)</label>
        <label class="field">AC'ye ek<input type="number" min="-5" max="10" data-sh-in="acBonus" value="${+c.acBonus || 0}" ${ed ? '' : 'disabled'}></label></details>`;
  };

  // Bilgi penceresindeki düğmeler: kimin çantasında olduğuna göre.
  Bag.actions = function (k) {
    const it = item(k), c = App.Sheet.current(); if (!it) return '';
    const out = [];
    if (c && App.canEditChar(c)) {
      const w = Bag.worn(c).find(x => x.k === k), e = (c.inv || []).find(x => x.k === k && !x.eq);
      if (e && it.use) out.push(['use', 'Kullan', 'primary']);
      if (e && Bag.canWear(it)) out.push(['on', it.w ? 'Eline al' : it.a ? 'Giy' : 'Tak', 'primary']);
      if (w) out.push(['off:' + w.slot, w.slot === 'weapon' ? 'Bırak' : 'Çıkar', '']);
      if (e && Object.values(S.chars).some(x => x.id !== c.id)) out.push(['give', 'Birine ver', '']);
      if (e) out.push(['drop', 'Birini at', 'danger-q']);
      if (Bag.canAdd()) out.push(['add', App.isGM() ? c.name + ' çantasına' : 'Çantama ekle', e || w ? '' : 'primary']);
    }
    if (App.isGM() && Object.values(S.chars).some(x => !c || x.id !== c.id)) out.push(['gmgive', 'Başkasına ver', '']);
    return out.map(([v, t, cls]) => `<button class="btn ${cls}" value="bag:${v}">${esc(t)}</button>`).join('');
  };
  Bag.act = async function (v, k) {
    const c0 = App.Sheet.current(), it = item(k); if (!it) return;
    if (v === 'gmgive' || v === 'give') {
      const list = Object.values(S.chars).filter(x => !c0 || x.id !== c0.id);
      const to = await App.dialog(`<form method="dialog" class="dlg"><h3>${esc(it.n)}: kime?</h3><div class="btnrow col">${list.map(x => `<button class="btn" value="${x.id}">${esc(x.name || 'İsimsiz')}</button>`).join('')}</div><div class="btnrow end"><button value="" class="btn">Vazgeç</button></div></form>`);
      if (!to || !S.chars[to]) return;
      if (v === 'give') { const a = deep(S.chars[c0.id]); if (!Bag.take(a, k)) return; App.setChar(a, true); }
      const b = deep(S.chars[to]); App.fixChar(b); Bag.put(b, k); App.setChar(b); App.toast(it.n + ' artık ' + b.name + ' çantasında.'); return;
    }
    const c = c0 && S.chars[c0.id]; if (!c || !App.canEditChar(c)) return;
    if (v === 'use') return useItem(c, k);
    const x = deep(c); App.fixChar(x);
    if (v === 'on') {
      Bag.equip(x, k);
      const att = x.inv.filter(e => e.eq && (item(e.k) || {}).att).length; if (it.att && att > 3) App.toast('Aynı anda en çok 3 eşyayla uyumlanabilirsin.', 'err');
      const a = it.a && it.a !== 'shield' && D.ARMOR[it.a], cl = D.CLASSES[c.cls]; if (a && cl && ({ l: 1, m: 2, h: 3 }[a[2]] || 0) > ({ l: 1, m: 2, h: 3 }[cl.armorMax] || 0)) App.toast('Sınıfın bu zırhta yetkin değil: Güç ve Çeviklik zarların dezavantajlı olur, büyü yapamazsın.', 'err');
    }
    else if (v.startsWith('off')) Bag.unequip(x, k, v.split(':')[1]);
    else if (v === 'drop') Bag.take(x, k);
    else if (v === 'add') { if (!Bag.canAdd()) return; Bag.put(x, k); App.toast(it.n + ' çantaya eklendi.'); }
    App.setChar(x);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-bag]'); if (!b) return;
    if (b.dataset.bag === 'find') { App.Guide.pick(); return; }
    Bag.act(b.dataset.bag === 'off' ? 'off:' + b.dataset.slot : b.dataset.bag, b.dataset.k);
  });
})();
