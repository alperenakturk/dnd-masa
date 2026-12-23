/* Hazır canavarlar (yalnızca GM): liste, özellik kartı, haritaya ekleme, tokendan saldırı. */
(function () {
  const App = window.App, D = window.D, R = window.R;
  const { $, $$, esc, uid } = App;
  const S = App.S;
  const B = App.Bestiary = {};
  const ABS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const FX_OF = { fire: 'fire', cold: 'frost', poison: 'toxic', acid: 'toxic', necrotic: 'necrotic', radiant: 'radiant', psychic: 'psychic', force: 'force', lightning: 'lightning', thunder: 'thunder' };
  const mod = s => Math.floor((s - 10) / 2);
  // Ağdan gelen token alanlarına güvenme: yalnızca listedeki gerçek anahtarlar.
  const getMon = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(D.MON, k) ? D.MON[k] : null;
  App.getMon = getMon;

  App.crText = cr => cr === 0.125 ? '1/8' : cr === 0.25 ? '1/4' : cr === 0.5 ? '1/2' : String(cr);

  // İkon: renkli daire + beyaz çizim. Herkesin cihazında aynı veri var; ağdan resim gitmez.
  const iconCache = {};
  App.monIcon = function (key, color) {
    if (!window.ICONS || !Object.prototype.hasOwnProperty.call(ICONS, key)) return null;
    const c = /^#[0-9a-f]{6}$/i.test(color || '') ? color : '#7a2a24';
    const ck = key + c;
    if (!iconCache[ck]) {
      iconCache[ck] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><circle cx="256" cy="256" r="256" fill="${c}"/><circle cx="256" cy="256" r="232" fill="none" stroke="#f1e6cc" stroke-opacity=".3" stroke-width="10"/><path fill="#f6ecd6" transform="translate(76 76) scale(.703)" d="${ICONS[key]}"/></svg>`);
    }
    return iconCache[ck];
  };

  // ---------- Liste (Masa sekmesinde) ----------
  const ui = { q: '', cr: 'all' };
  const CRF = [['all', 'Hepsi'], ['low', '0–½'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4+']];
  function match(m) {
    const q = ui.q.trim().toLocaleLowerCase('tr');
    if (q && !(m.n + ' ' + m.en + ' ' + m.ty).toLocaleLowerCase('tr').includes(q)) return false;
    if (ui.cr === 'all') return true;
    if (ui.cr === 'low') return m.cr < 1;
    if (ui.cr === '4') return m.cr >= 4;
    return m.cr === +ui.cr;
  }
  function rowHTML(m) {
    return `<li><button class="mon" data-mon="${m.k}"><img src="${App.monIcon(m.ic, m.col)}" alt="" width="40" height="40">
      <span class="mon-n"><b>${esc(m.n)}</b><small>${esc(D.SIZES[m.sz][0])} ${esc(m.ty.toLocaleLowerCase('tr'))}</small></span>
      <span class="mon-s"><i>Zorluk ${App.crText(m.cr)}</i><small>HP ${m.hp} · AC ${m.ac}</small></span></button></li>`;
  }
  B.html = function () {
    return `<h3>Hazır canavarlar</h3>
      <p class="muted small">${D.MONSTERS.length} yaratık. Birine dokun: özelliklerini gör, kaç tane istediğini seç, haritaya ekle.</p>
      <input type="search" class="mon-q" placeholder="Ara: goblin, iskelet, ejderha…" aria-label="Canavar ara" value="${esc(ui.q)}">
      <div class="seg crf" role="group" aria-label="Zorluk">${CRF.map(([v, l]) => `<button type="button" data-crf="${v}" class="${ui.cr === v ? 'on' : ''}" aria-pressed="${ui.cr === v}">${l}</button>`).join('')}</div>
      <ul class="monlist"></ul>`;
  };
  App.mounts.bestiary = B.mount = function (sec) {
    if (!sec) return;
    sec.innerHTML = B.html(); fill(sec);
  };
  function fill(sec) {
    const list = D.MONSTERS.filter(match);
    $('.monlist', sec).innerHTML = list.length ? list.map(rowHTML).join('') : '<li class="empty">Bu aramayla eşleşen canavar yok.</li>';
  }
  document.addEventListener('input', e => {
    if (!e.target.matches('.mon-q')) return;
    ui.q = e.target.value; fill(e.target.closest('[data-sec]'));
  });
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-crf]');
    if (f) {
      ui.cr = f.dataset.crf;
      const sec = f.closest('[data-sec]');
      $$('[data-crf]', sec).forEach(b => { b.classList.toggle('on', b === f); b.setAttribute('aria-pressed', b === f); });
      fill(sec); return;
    }
    const m = e.target.closest('[data-mon]');
    if (m && App.isGM()) openAdd(m.dataset.mon);
  });

  // ---------- Özellik kartı ----------
  function actText(a) {
    const dt = t => esc(D.DT[t] || t || '');
    if (a.dc) return `<b>${esc(a.n)}.</b> DC ${a.dc} ${esc(D.ABS[a.s])} kurtarması${a.d && a.d !== '0' ? `, ${esc(a.d)} ${dt(a.t)}` : ''}. ${esc(a.x || '')}`;
    if (a.auto) return `<b>${esc(a.n)}.</b> ${esc(a.d)} ${dt(a.t)}. ${esc(a.x || '')}`;
    return `<b>${esc(a.n)}.</b> Saldırı ${R.sign(a.b)}, ${esc(a.r || '1,5 m')}. İsabet: ${a.d !== '0' ? esc(a.d) + ' ' + dt(a.t) : 'hasar yok'}${a.d2 ? ' + ' + esc(a.d2) + ' ' + dt(a.t2) : ''}. ${esc(a.x || '')}`;
  }
  function statHTML(m) {
    return `<div class="stat-head"><img src="${App.monIcon(m.ic, m.col)}" alt="" width="64" height="64"><div><h3>${esc(m.n)}</h3>
        <p class="muted small">${esc(D.SIZES[m.sz][0])} ${esc(m.ty.toLocaleLowerCase('tr'))} · Zorluk ${App.crText(m.cr)} (${m.xp} XP) · <i>${esc(m.en)}</i></p></div></div>
      <div class="stat-line"><span><b>AC</b> ${m.ac}</span><span><b>HP</b> ${m.hp} (${esc(m.hd)})</span><span><b>Hız</b> ${esc(m.spd)}</span></div>
      <div class="stat-ab">${D.ABIL.map(([k, , s], i) => `<span><small>${s}</small><b>${m.ab[i]}</b><em>${R.sign(mod(m.ab[i]))}</em></span>`).join('')}</div>
      ${m.sen ? `<p class="small"><b>Duyular:</b> ${esc(m.sen)}</p>` : ''}${m.res ? `<p class="small"><b>Direnç:</b> ${esc(m.res)}</p>` : ''}
      ${(m.tr || []).map(([n, d]) => `<p class="small"><b>${esc(n)}.</b> ${esc(d)}</p>`).join('')}
      <h4 class="sec">Eylemler</h4>
      ${m.m ? `<p class="small"><b>Çoklu saldırı.</b> ${esc(m.m)}</p>` : ''}
      ${m.a.map(a => `<p class="small">${actText(a)}</p>`).join('')}`;
  }
  App.showMonster = function (k) {
    const m = getMon(k); if (!m) return;
    App.dialog(`<form method="dialog" class="dlg statblock">${statHTML(m)}<div class="btnrow end"><button value="no" class="btn">Kapat</button></div></form>`);
  };
  B.openAdd = k => openAdd(k);
  async function openAdd(k) {
    const m = getMon(k); if (!m) return;
    const v = await App.dialog(`<form method="dialog" class="dlg statblock">${statHTML(m)}
      <div class="addrow">
        <label class="field">Kaç tane<input name="count" type="number" min="1" max="12" value="1" inputmode="numeric"></label>
        <div><label class="check"><input type="checkbox" name="roll"> HP'yi zarla belirle (${esc(m.hd)})</label>
        <label class="check"><input type="checkbox" name="hide" checked> HP'yi oyunculardan gizle</label>
        <label class="check"><input type="checkbox" name="hid"> Gizli ekle: sen görünür yapana kadar oyuncular görmez</label></div>
      </div>
      <div class="btnrow end"><button value="no" class="btn" formnovalidate>Vazgeç</button><button value="yes" class="btn primary">Haritaya ekle</button></div></form>`);
    if (v !== 'yes') return;
    const f = $('#dialog form');
    B.add(k, Math.max(1, Math.min(12, parseInt(f.count.value, 10) || 1)), f.roll.checked, f.hide.checked, f.hid.checked);
  }
  // Haritaya ekle. Aynı addan önceden varsa numara kaldığı yerden devam eder (Goblin 3, Goblin 4…).
  B.add = function (k, n, rollHp, hide, hid) {
    const m = getMon(k); if (!m) return [];
    const size = D.SIZES[m.sz][1];
    const used = new Set(Object.values(S.toks).map(t => t.name));
    const c = App.Board ? App.Board.viewCenterCell() : { x: 2, y: 2 };
    const first = m.a.find(a => a.b != null) || m.a[0];
    const made = [];
    let num = 1;
    for (let i = 0; i < n; i++) {
      let name = m.n;
      if (n > 1 || used.has(name)) { while (used.has(m.n + ' ' + num)) num++; name = m.n + ' ' + num; }
      used.add(name);
      const hp = rollHp ? Math.max(1, R.rollDice(m.hd, {}).total) : m.hp;
      const at = App.Board ? App.Board.freeCell(Math.round(c.x), Math.round(c.y), size) : { x: c.x + i, y: c.y };
      const t = { id: uid('t'), kind: 'npc', name, x: at.x, y: at.y, size, hp, maxHp: hp, ac: m.ac, init: mod(m.ab[1]), hideHp: !!hide,
        atk: { b: first.b || 0, dmg: first.d || '1d4' }, mon: k, icon: m.ic, color: m.col, cr: m.cr, img: null, cond: [] }; if (hid) t.hid = 1;
      App.setTok(t, true); made.push(t);
    }
    App.render(); App.toast(n > 1 ? `${n} ${m.n} haritaya eklendi.` : `${made[0].name} haritaya eklendi.`);
    App.showTab('board');
    return made;
  };

  // ---------- Token panelinden saldırı ----------
  App.monsterActions = function (t) {
    const m = getMon(t.mon); if (!m) return '';
    return (m.m ? `<p class="small muted tp-multi">${esc(m.m)}</p>` : '') + `<div class="tp-actbtns">${m.a.map((a, i) => {
      const what = a.dc ? `DC ${a.dc} ${D.ABS[a.s]}` : a.auto ? 'isabet' : R.sign(a.b);
      const dmg = a.d && a.d !== '0' ? `${a.d}${a.d2 ? '+' + a.d2 : ''}` : '';
      return `<button class="btn small" data-tp="mact" data-i="${i}" title="${esc(actText(a).replace(/<[^>]+>/g, ''))}"><b>${esc(a.n.replace(/ \(.*\)$/, ''))}</b>&nbsp;<span>${esc(what)}${dmg ? ' · ' + esc(dmg) : ''}</span></button>`;
    }).join('')}</div>`;
  };
  App.monsterRoll = function (t, i) {
    const m = getMon(t.mon); const a = m && m.a[i]; if (!a) return;
    const fx = FX_OF[a.t2] || FX_OF[a.t] || 'slash';
    const hasDmg = a.d && a.d !== '0';
    if (a.dc) {
      const lines = hasDmg ? [App.dmgLine('Hasar', a.d, {}, a.t)] : [{ k: 'Zorluk (DC)', total: a.dc, detail: D.ABN[a.s] + ' kurtarması' }];
      if (hasDmg) lines.push({ k: 'Kurtarma', total: a.dc, detail: 'DC ' + a.dc + ' ' + D.ABN[a.s] + '; başarılıysa genelde yarı hasar' });
      App.roll({ who: t.name, label: a.n, lines, fx, note: a.x || '' });
      return;
    }
    if (a.auto) { App.roll({ who: t.name, label: a.n, lines: [App.dmgLine('Hasar', a.d, {}, a.t)], fx, note: a.x || '' }); return; }
    const hit = App.d20Line('Saldırı', a.b);
    const lines = [hit];
    if (hasDmg && !hit.fumble) {
      lines.push(App.dmgLine('Hasar', a.d, {}, a.t, hit.crit));
      if (a.d2) lines.push(App.dmgLine('Ek hasar', a.d2, {}, a.t2, hit.crit));
    }
    App.roll({ who: t.name, label: a.n, lines, fx, note: a.x || '' });
  };
})();
