/* Karakter kağıdı: bölümler hem tam kağıtta hem telefondaki hızlı panelde aynı koddan çizilir. */
(function () {
  const App = window.App, D = window.D, R = window.R;
  const { $, $$, esc, deep } = App;
  const S = App.S;
  const Sh = App.Sheet = {};
  const sg = R.sign;
  const CT = { A: 'Aksiyon', B: 'Bonus aksiyon', T: 'Tepki' };
  const USE = { 'Kesici Sözler': 'binsp', 'Ozan İlhamı': 'binsp', 'Taktik Zihin': 'sw', 'Toprağın Yardımı': 'ws', 'İkinci Soluk': 'sw', 'Tanrısal Kıvılcım': 'cd', 'Doğaüstü Metabolizma': 'um' };
  const own = (o, k) => (o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined);

  function curHp(c, o) { return c.hp.cur == null ? o.maxHp : Math.min(c.hp.cur, o.maxHp); }
  Sh.applyHp = function (c, d) {
    const o = R.compute(c); let cur = curHp(c, o);
    if (d < 0) {
      let dmg = -d; const tmp = +c.hp.temp || 0;
      if (tmp) { const u = Math.min(tmp, dmg); c.hp.temp = tmp - u; dmg -= u; }
      const was = cur; cur = Math.max(0, cur - dmg);
      if (cur === 0 && was > 0) {
        if (!c.cond.includes('unconscious')) c.cond.push('unconscious');
        if (dmg - was >= o.maxHp) App.toast((c.name || 'Karakter') + ': kalan hasar en yüksek canı kadar ya da fazla. Kurala göre anında ölür (GM karar verir).', 'err');
        else App.toast((c.name || 'Karakter') + ' 0 HP: baygın. Sırası gelince ölüm kurtarma zarı atar.');
      } else if (was === 0 && dmg > 0) {
        // 0 HP'deyken hasar almak bir başarısız ölüm zarı sayılır.
        c.death = Object.assign({ s: 0, f: 0 }, c.death); c.death.f = Math.min(3, (+c.death.f || 0) + 1);
        App.toast((c.name || 'Karakter') + ' baygınken hasar aldı: 1 başarısız ölüm zarı' + (c.death.f >= 3 ? ' (3 oldu: öldü).' : '.'), 'err');
      }
    } else {
      cur = Math.min(o.maxHp, cur + d);
      if (cur > 0) { c.death = { s: 0, f: 0 }; c.cond = c.cond.filter(x => x !== 'unconscious'); }
    }
    c.hp.cur = cur;
  };
  function resLeft(c, r) { return Math.max(0, r.max - (+(c.res || {})[r.k] || 0)); }
  function useRes(c, k, n) { c.res = c.res || {}; c.res[k] = (+c.res[k] || 0) + (n || 1); }

  // ---------- Hangi karakter? ----------
  function visibleChars() {
    const all = Object.values(S.chars);
    return App.isGM() ? all : all.filter(c => c.owner === S.me.pid);
  }
  function currentChar() {
    const vis = visibleChars();
    let c = S.ui.charId && S.chars[S.ui.charId];
    if (!c || !vis.includes(c)) c = vis[0] || null;
    S.ui.charId = c ? c.id : null;
    return c;
  }

  // Kağıtta başka mesajlardan gelen bilgiler: haritada mı (token), sahibin adı (kim bağlı).
  // Token/bağlantı mesajı gelince kağıdı yalnızca bunlar değiştiyse yeniden çiz.
  function extSig() {
    const c = S.ui.charId && S.chars[S.ui.charId]; if (!c) return '';
    const onMap = Object.values(S.toks).some(t => t.charId === c.id);
    const p = c.owner && S.pres[c.owner];
    // Seçicideki çiplerde her karakterin sahibinin adı da yazıyor.
    const owners = Object.values(S.chars).map(x => x.owner && S.pres[x.owner] ? S.pres[x.owner].name || '' : '');
    return JSON.stringify([c.id, onMap, p ? p.name + App.isOn(p) : '', Object.keys(S.chars).length, owners]);
  }
  Sh.stale = () => { const el = document.getElementById('tab-sheet'); return !!el && el.dataset.sig !== extSig(); };
  Sh.current = currentChar;
  Sh.curHp = curHp;
  Sh.hasSpells = (c, o) => allSpells(c, o).length > 0;

  // ---------- Bölümler ----------
  const SEC = {
    attack: ['Saldır', 'u-attack'], spells: ['Büyü', 'u-spell'], skills: ['Beceri', 'u-skill'], bag: ['Çanta', 'u-bag'], hp: ['Can', 'u-heart'], feats: ['Özellik', 'u-crown'], about: ['Hakkında', 'u-feather']
  };
  const itemIcon = k => { const it = own(D.ITEMS, k); return it && App.monIcon(it.ic, it.col); };
  const atkIcon = a => itemIcon(a.k) || itemIcon(a.base) || App.monIcon(a.k === 'unarmed' ? 'u-attack' : 'u-attack', '#5b4a39');
  const spIcon = s => App.monIcon('u-spell', (own(D.SCHOOLS, s.sch) || [0, '#3b5b86'])[1]) || '';
  const S_ = {};
  S_.attack = function (c, o, ed) {
    const cans = allSpells(c, o).map(id => D.SPELLS[id]).filter(s => s.lv === 0 && s.dmg && (s.atk || s.save));
    return `<div class="adv-row" data-advbox></div>
      ${toggleRow(c, o)}
      ${o.extraAttack > 1 ? '<p class="note small">Ek Saldırı: Saldırı aksiyonunda <b>iki kez</b> vurursun. Düğmeye iki kez bas.</p>' : ''}
      <div class="atklist">${o.attacks.map(a => `<div class="atk">
        <button class="atk-main" data-sh="atk" data-k="${esc(a.k)}"><img src="${atkIcon(a)}" alt=""><span class="atk-n">${esc(a.n)}<small>${esc(a.range)}${a.mastery ? ' · ' + esc((D.MASTERY[a.mastery] || [''])[0]) : ''}${a.prof ? '' : ' · yetkin değil'}</small></span>
          <span class="atk-b">${sg(a.atk)}</span><span class="atk-d">${a.die ? esc(a.die) + (a.dm ? sg(a.dm) : '') : a.flat}<small>${esc(D.DT[a.dt])}${a.xdmg ? ' +' + esc(a.xdmg[0]) : ''}</small></span></button>
        ${a.vers ? `<button class="btn small" data-sh="atk" data-k="${esc(a.k)}" data-two="1" title="İki elle: ${a.vers}">2 el</button>` : ''}
        ${own(D.ITEMS, a.k) ? `<button class="inf" data-info="item:${esc(a.k)}" aria-label="${esc(a.n)} hakkında">?</button>` : ''}</div>`).join('')}
        ${cans.map(s => spellRow(s, c, o, ed)).join('')}
        ${o.breath ? `<div class="atk"><button class="atk-main" data-sh="breath"><img src="${App.monIcon('u-spell', '#a33a2a')}" alt=""><span class="atk-n">Nefes Silahı<small>4,5 m koni ya da 9 m çizgi · Çeviklik kurtarması</small></span><span class="atk-b">DC ${o.breath.dc}</span><span class="atk-d">${o.breath.dice}<small>${esc(D.DT[o.breath.dt])}</small></span></button></div>` : ''}
      </div>
      <p class="muted small">Dokun: isabet ve hasar birlikte atılır. İsabet zarı hedefin AC'sine eşit ya da büyükse vurdun.</p>
      ${o.res.length ? `<h3 class="sec">Sınırlı hakların</h3><div class="reslist">${o.res.map(r => resRow(c, r, ed)).join('')}</div>` : ''}
      ${o.feats.some(f => f.roll) ? `<div class="btnrow">${o.feats.filter(f => f.roll).map(f => `<button class="btn" data-sh="froll" data-n="${esc(f.n)}" ${ed ? '' : 'disabled'}>${esc(f.n.replace(/ \(.*\)/, ''))}</button>`).join('')}</div>` : ''}
      ${D.CHEAT ? `<details class="more"><summary>Sıran gelince ne yapabilirsin?</summary><ul class="cheat">${D.CHEAT.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}`;
  };
  S_.spells = (c, o, ed) => spellSection(c, o, ed) || '<p class="empty">Bu karakter büyü yapmıyor.</p>';
  S_.skills = function (c, o) {
    return `<div class="adv-row" data-advbox></div>
      <p class="muted small">GM "Algı zarı at" derse buradan dokun. Koyu olanlarda yetkinsin.</p>
      <div class="skills">${Object.entries(D.SKILLS).map(([k, s]) => `<button class="sk ${o.prof.has(k) ? 'prof' : ''} ${o.exp.has(k) ? 'exp' : ''}" data-sh="skill" data-k="${k}" title="${esc(s[2])}"><span class="sk-n">${esc(s[0])}<small>${esc(s[2])}</small></span><b>${sg(o.skill[k])}</b></button>`).join('')}</div>
      <h3 class="sec">Yetenekler ve kurtarmalar</h3>
      <section class="abil">${D.ABIL.map(([k, n]) => `<div class="ab">
        <button class="ab-main" data-sh="check" data-a="${k}" title="${esc(n)} kontrolü at"><span class="ab-n">${n}</span><b>${sg(o.mod[k])}</b><small>${o.score[k]}</small></button>
        <button class="ab-save ${o.saveProf.has(k) ? 'prof' : ''}" data-sh="save" data-a="${k}" title="${esc(n)} kurtarma atışı">Kurtarma ${sg(o.save[k])}</button></div>`).join('')}</section>`;
  };
  S_.bag = (c, o, ed) => (App.Bag ? App.Bag.html(c, o, ed) : '');
  S_.hp = function (c, o, ed) {
    const hp = curHp(c, o), on = c.cond;
    return `<div class="hpbox ${hp === 0 ? 'down' : hp <= o.maxHp / 4 ? 'low' : ''}">
        <div class="hpnum"><b>${hp}</b><span>/ ${o.maxHp} can</span>${+c.hp.temp ? `<em title="Geçici can">+${+c.hp.temp} geçici</em>` : ''}</div>
        <span class="hpline"><i style="width:${Math.round(100 * hp / o.maxHp)}%"></i></span>
        ${ed ? `<div class="hpstep"><button data-sh="hpq" data-n="-5">−5</button><button data-sh="hpq" data-n="-1">−1</button><button data-sh="hpq" data-n="1">+1</button><button data-sh="hpq" data-n="5">+5</button></div>
        <div class="hpctl"><input type="number" inputmode="numeric" min="0" max="999" data-sh-in="amt" placeholder="Miktar" aria-label="HP miktarı">
          <button class="btn dmg" data-sh="dmg">Hasar</button><button class="btn heal" data-sh="heal">İyileş</button><button class="btn" data-sh="temp" title="Geçici can: önce bu azalır">Geçici</button></div>` : ''}
      </div>
      ${hp === 0 ? `<section class="death"><b>Ölüm kurtarma zarları</b><p class="small">Sıran gelince zar at: 10+ başarı. 3 başarı: dengede kalırsın, 3 başarısızlık: ölürsün. Doğal 20: 1 canla kalkarsın.</p>
        <div class="dsr"><span>Başarı</span>${[0, 1, 2].map(i => `<button class="pip ${c.death.s > i ? 'on ok' : ''}" data-sh="ds" data-i="${i + 1}" aria-label="Başarı ${i + 1}"></button>`).join('')}
        <span>Başarısız</span>${[0, 1, 2].map(i => `<button class="pip ${c.death.f > i ? 'on bad' : ''}" data-sh="df" data-i="${i + 1}" aria-label="Başarısızlık ${i + 1}"></button>`).join('')}
        ${ed ? '<button class="btn" data-sh="deathroll">Ölüm zarı at</button>' : ''}</div></section>` : ''}
      <h3 class="sec">Durum</h3>
      <div class="chips">${Object.keys(D.CONDITIONS).map(k => `<button class="chip ${on.includes(k) ? 'on' : ''}" data-sh="cond" data-k="${k}" title="${esc(D.CONDITIONS[k][1])}" ${ed ? '' : 'disabled'}>${esc(D.CONDITIONS[k][0])}</button>`).join('')}
        <button class="chip ${c.insp ? 'on gold' : ''}" data-sh="insp" title="Kahramanlık İlhamı: bir zarı yeniden atma hakkı" ${ed ? '' : 'disabled'}>İlham</button></div>
      ${on.length || c.insp ? `<ul class="condnotes">${on.map(k => `<li><b>${esc((D.CONDITIONS[k] || [k])[0])}:</b> ${esc((D.CONDITIONS[k] || ['', ''])[1])}</li>`).join('')}${c.insp ? '<li><b>İlham:</b> Bir zarını yeniden atabilirsin; kullanınca kapat.</li>' : ''}</ul>` : ''}
      ${ed ? `<h3 class="sec">Dinlenme</h3><div class="btnrow"><button class="btn" data-sh="short">Kısa dinlenme (1 saat)</button><button class="btn" data-sh="long">Uzun dinlenme (8 saat)</button></div>
        <p class="muted small">Kısa: can zarı harcayıp iyileşirsin (kalan ${Math.max(0, o.lvl - (+c.hdUsed || 0))}/${o.lvl}), bazı haklar dolar. Uzun: her şey dolar.</p>` : ''}`;
  };
  S_.feats = (c, o, ed) => `${o.res.length ? `<div class="reslist">${o.res.map(r => resRow(c, r, ed)).join('')}</div>` : ''}
      <div class="featlist">${o.feats.map(f => `<details class="feat"><summary><b>${esc(f.n)}</b><small>${esc(f.src)}</small>${f.roll && ed ? `<button class="btn small" data-sh="froll" data-n="${esc(f.n)}">At</button>` : ''}</summary><p>${esc(f.d)}</p></details>`).join('')}</div>`;
  const persHTML = c => { const l = App.Wizard.PERS.filter(([k]) => typeof (c.pers || {})[k] === 'string' && c.pers[k]); return l.length ? `<dl class="persview">${l.map(([k, n]) => `<div><dt>${n}</dt><dd>${esc(c.pers[k])}</dd></div>`).join('')}</dl>` : ''; };
  S_.about = function (c, o, ed) {
    const b = App.canBuild(c);
    return `<div class="about"><img class="full" src="${App.fullURL(c)}" alt="${esc(c.name)}"><div>
        <p><b>${esc(o.sp.n)}</b>, ${esc(o.cl.n)}, seviye ${o.lvl}<br><span class="muted">Geçmişi: ${esc(o.bg.n)}${(c.avatar || {}).h || window.Avatar ? '<br>Boyu: ' + Avatar.heightOf(c.avatar, c.species) + ' cm' : ''}</span></p>
        ${b ? `<div class="btnrow col"><button class="btn" data-sh="look">Görünüşü değiştir</button><button class="btn" data-sh="edit">Karakteri düzenle</button>
          ${o.lvl < (D.MAX_LEVEL || 5) && (App.isGM() || !+App.opt('lvl') || o.lvl < +App.opt('lvl')) ? `<button class="btn" data-sh="levelup">Seviye ${o.lvl + 1} yap</button>` : ''}</div>` : '<p class="muted small">GM karakter değişikliklerini kilitledi.</p>'}
        <button class="linkbtn" data-info="species:${c.species}">${esc(o.sp.n)} hakkında</button> · <button class="linkbtn" data-info="class:${c.cls}">${esc(o.cl.n)} hakkında</button></div></div>
      ${persHTML(c)}<label class="field">Hikâyen ve notların<textarea class="notes" rows="7" data-sh-in="notes" placeholder="Nereden geldin, neyin peşindesin? Oyunda duyduğun isimleri de buraya yaz." ${ed ? '' : 'disabled'}>${esc(c.notes)}</textarea></label>
      ${App.isGM() ? '<div class="btnrow"><button class="btn" data-sh="owner">Kimin karakteri…</button><button class="btn danger-q" data-sh="delete">Karakteri sil</button></div>' : ''}`;
  };
  Sh.sectionHTML = function (k, c) { const o = R.compute(c); return S_[k](c, o, App.canEditChar(c)); };

  // Bir kutuyu yeniden çiz: açık açıklamalar ve kaydırma yeri kalsın, yazı yazılırken bekle.
  const pend = new Set();
  function paint(host, key, html) {
    const ae = document.activeElement;
    if (host.contains(ae) && ae.matches('input:not([type=checkbox]),textarea,select')) { pend.add(host); return false; }
    pend.delete(host);
    const keyOf = d => (d.querySelector('summary > :first-child') || d.querySelector('summary') || d).textContent.trim().slice(0, 40);
    const same = host.dataset.pk === key, open = same ? new Set($$('details[open]', host).map(keyOf)) : new Set(), y = host.scrollTop;
    const amt = same && $('[data-sh-in="amt"]', host) ? $('[data-sh-in="amt"]', host).value : '';
    if (!App.setHTML(host, html)) return true;
    host.dataset.pk = key;
    if (open.size) $$('details', host).forEach(d => { if (open.has(keyOf(d))) d.open = true; });
    if (amt) { const a = $('[data-sh-in="amt"]', host); if (a) a.value = amt; }
    host.scrollTop = same ? y : 0;
    App.renderAdv();
    return true;
  }
  document.addEventListener('focusout', () => setTimeout(() => { if (![...pend].some(h => !h.contains(document.activeElement))) return; Sh.render(); if (S.ui.quick) App.renderQuick(); }, 50));

  Sh.renderQuick = function (host, k) {
    const c = currentChar();
    if (!c) { App.setHTML(host, '<p class="empty">Önce karakterini oluştur.</p><button class="btn primary big" data-sh="new">Karakter oluştur</button>'); return; }
    paint(host, c.id + k, Sh.sectionHTML(k, c));
  };

  Sh.render = function () {
    const el = $('#tab-sheet'); if (!el) return;
    const vis = visibleChars();
    const c = currentChar();
    const gm = App.isGM();
    const picker = (vis.length > 1 || gm) ? `<div class="charpick">${vis.map(x => `<button class="chip ${c && x.id === c.id ? 'on' : ''}" data-sh="pick" data-id="${x.id}">${esc(x.name || 'İsimsiz')}${gm && x.owner && S.pres[x.owner] ? ' · ' + esc(S.pres[x.owner].name || '') : ''}</button>`).join('')}<button class="chip add" data-sh="new">+ Yeni</button></div>` : '';
    if (!c) {
      const lock = !gm && !App.opt('edit');
      if (paint(el, 'none', `<div class="pane-pad">${picker}<div class="empty-hero">${App.logo()}<h2>${gm ? 'Henüz karakter yok' : lock ? 'GM karakterini hazırlıyor' : 'Karakterini oluştur'}</h2>
        <p>${gm ? 'Oyuncular girince kendi karakterlerini kurar. İstersen onlar için ya da bir NPC olarak sen de kurabilirsin.' : lock ? 'Hazır olunca burada görünecek.' : 'Hazır bir kahraman seç ya da adım adım kendin kur. Hesapların hepsini site yapar.'}</p>
        ${lock ? '' : '<button class="btn primary big" data-sh="new">Karakter oluştur</button>'}</div></div>`)) el.dataset.sig = extSig();
      return;
    }
    const o = R.compute(c), ed = App.canEditChar(c), hp = curHp(c, o);
    const onMap = Object.values(S.toks).some(t => t.charId === c.id);
    let sec = S.ui.sec; if (!SEC[sec] || (sec === 'spells' && !Sh.hasSpells(c, o))) sec = 'attack';
    const miss = R.missing ? R.missing(c) : [];
    const ok = paint(el, c.id, `<div class="pane-pad sheet ${ed ? '' : 'ro'}">${picker}
      <section class="sh-head">
        <button class="sh-avb" data-sh="sec" data-k="about" aria-label="Görünüş"><img class="sh-av" src="${App.avatarURL(c)}" alt=""></button>
        <div class="sh-id"><h2>${esc(c.name || 'İsimsiz')}</h2>
          <p>Seviye ${o.lvl} ${esc(o.sp.n)}${c.lineage && o.sp.lineages && o.sp.lineages[c.lineage] ? ' (' + esc(o.sp.lineages[c.lineage][0]) + ')' : ''} ${esc(o.cl.n)}</p>
          <p class="muted small">${gm ? (c.npc ? '' : 'Oyuncu: ') + esc(App.ownerLabel(c)) : esc(o.bg.n)}</p>
          ${App.hpBar(hp, o.maxHp)}</div>
      </section>
      ${miss.length && App.canBuild(c) ? `<div class="note warnbox"><b>Eksik seçimlerin var:</b> ${miss.map(esc).join(', ')}.<div class="btnrow"><button class="btn small primary" data-sh="fill">Benim için tamamla</button><button class="btn small" data-sh="edit">Kendim seçeyim</button></div></div>` : ''}
      ${ed ? `<div class="btnrow tight">
        ${onMap ? '<button class="btn" data-sh="locate">Haritada göster</button>' : gm || App.opt('move') ? '<button class="btn primary" data-sh="place">Haritaya koy</button>' : ''}
        ${gm || c.npc ? '' : `<button class="btn ${c.ready ? 'on-ok' : 'primary'}" data-sh="ready" aria-pressed="${!!c.ready}">${c.ready ? 'Hazırsın' : 'Hazırım'}</button>`}
        ${App.canBuild(c) ? '<button class="btn" data-sh="edit">Düzenle</button>' : ''}
      </div>` : ''}
      <section class="vitals">
        <button class="stat tap" data-sh="sec" data-k="hp"><span class="lbl">Can</span><b class="hpnum0">${hp}</b><small>/ ${o.maxHp}</small></button>
        <button class="stat tap" data-info="rule:ac"><span class="lbl">Zırh (AC)</span><b>${o.ac}</b><small>${esc(o.acNote)}</small></button>
        <button class="stat tap" data-sh="init"><span class="lbl">İnisiyatif</span><b>${sg(o.init)}</b><small>${o.initAdv ? 'avantajlı' : 'dokun, at'}</small></button>
        <button class="stat tap" data-info="rule:hareket"><span class="lbl">Hız</span><b>${String(o.speed).replace('.', ',')}</b><small>metre · ${Math.floor(o.speed / 1.5)} kare</small></button>
        <button class="stat tap" data-info="rule:pasif-algi"><span class="lbl">Pasif Algı</span><b>${o.passive}</b><small>${o.dv ? 'karanlıkta ' + o.dv + ' m' : 'karanlıkta görmez'}</small></button>
      </section>
      <nav class="sectabs" aria-label="Kağıdın bölümleri">${Object.entries(SEC).filter(([k]) => k !== 'spells' || Sh.hasSpells(c, o)).map(([k, x]) => `<button class="${k === sec ? 'on' : ''}" data-sh="sec" data-k="${k}" aria-pressed="${k === sec}">${App.ic(x[1])}<span>${x[0]}</span></button>`).join('')}</nav>
      <div class="secbody" data-sec-open="${sec}">${S_[sec](c, o, ed)}</div>
    </div>`);
    if (ok) { el.dataset.cid = c.id; el.dataset.sig = extSig(); }
  };

  function toggleRow(c, o) {
    const t = c.toggles || {}; const out = [];
    if (c.cls === 'barbarian') out.push(`<label class="tg ${t.raging ? 'on' : ''}"><input type="checkbox" data-sh-in="tg-raging" ${t.raging ? 'checked' : ''}> Öfkeli (+2 hasar)</label>`);
    if (o.sneak) out.push(`<label class="tg ${t.sneak ? 'on' : ''}"><input type="checkbox" data-sh-in="tg-sneak" ${t.sneak ? 'checked' : ''}> Sonraki vuruşa Sinsi Saldırı (+${o.sneak})</label>`);
    if (t.hm) out.push(`<label class="tg on"><input type="checkbox" data-sh-in="tg-hm" checked> Avcının İşareti (+1d6)</label>`);
    if (t.df) out.push(`<label class="tg on"><input type="checkbox" data-sh-in="tg-df" checked> Tanrısal Lütuf (+1d4)</label>`);
    if (t.prey || (c.cls === 'ranger' && o.lvl >= 3 && c.choices.prey === 'colossus')) out.push(`<label class="tg ${t.colossus ? 'on' : ''}"><input type="checkbox" data-sh-in="tg-colossus" ${t.colossus ? 'checked' : ''}> Dev Avcısı (+1d8, canı eksik hedef)</label>`);
    return out.length ? `<div class="toggles">${out.join('')}</div>` : '';
  }
  function resRow(c, r, ed) {
    const used = +(c.res || {})[r.k] || 0; const left = Math.max(0, r.max - used);
    const rest = r.rest === 'short' ? 'kısa dinlenmede dolar' : r.short ? 'kısa dinlenmede ' + r.short + ' geri' : 'uzun dinlenmede dolar';
    if (r.pool || r.max > 6) return `<div class="res"><span class="res-n">${esc(r.n)}</span><span class="pool"><b>${left}</b>/${r.max}</span>${ed ? `<button class="btn ghost small" data-sh="pool" data-k="${r.k}">Harca</button>` : ''}<small>${rest}</small></div>`;
    return `<div class="res"><span class="res-n">${esc(r.n)}</span><span class="pips">${Array.from({ length: r.max }, (_, i) => `<button class="pip ${i < left ? 'on' : ''}" data-sh="res" data-k="${r.k}" data-i="${i}" aria-label="${esc(r.n)} hakkı ${i + 1}" ${ed ? '' : 'disabled'}></button>`).join('')}</span><small>${rest}</small></div>`;
  }

  function spellRow(s, c, o, ed, tag) {
    return `<div class="atk"><button class="atk-main sp" data-sh="cast" data-id="${s.id}" ${ed ? '' : 'disabled'}><img src="${spIcon(s)}" alt=""><span class="atk-n">${esc(s.n)}${tag || ''}<small>${esc(CT[s.ct] || s.ct)} · ${esc(s.r)}${s.c ? ' · konsantrasyon' : ''}${s.rit ? ' · ritüel' : ''}</small></span><span class="sp-s">${esc(spellSumm(s, c, o))}</span></button>
      <button class="inf" data-info="spell:${s.id}" aria-label="${esc(s.n)} ne yapar?">?</button></div>`;
  }
  function spellSection(c, o, ed) {
    const ids = allSpells(c, o);
    if (!ids.length) return '';
    const cast = o.cast, slots = cast ? cast.slots : {}, caster = cast || o.innate, lines = [];
    lines.push(`<div class="spellhead"><span>Büyü saldırısı <b>${sg(caster.atk)}</b></span><span>Kurtarma zorluğu <b>DC ${caster.dc}</b></span></div>`);
    if (cast && Object.keys(slots).length) {
      lines.push(`<div class="slots">${Object.entries(slots).map(([lv, n]) => { const used = +(c.slots || {})[lv] || 0; return `<div class="slotrow"><span>${lv}. seviye slot</span><span class="pips">${Array.from({ length: n }, (_, i) => `<button class="pip ${i < n - used ? 'on' : ''}" data-sh="slot" data-lv="${lv}" data-i="${i}" aria-label="${lv}. seviye slot ${i + 1}" ${ed ? '' : 'disabled'}></button>`).join('')}</span></div>`; }).join('')}
        <p class="muted small">Dolu daire: kullanabileceğin büyü hakkı (slot). Büyü yapınca kendiliğinden düşer, ${cast.type === 'pact' ? 'kısa' : 'uzun'} dinlenmede dolar.</p></div>`);
    }
    const byLv = {};
    ids.forEach(id => { const s = D.SPELLS[id]; (byLv[s.lv] = byLv[s.lv] || []).push(id); });
    Object.keys(byLv).sort().forEach(lv => {
      const left = +lv && cast ? Object.keys(slots).some(L => +L >= +lv && slots[L] - (+(c.slots || {})[L] || 0) > 0) : true;
      lines.push(`<h4 class="sublvl">${+lv === 0 ? 'Cantrip: sınırsız kullan' : lv + '. seviye'}${left ? '' : ' <small>(slot kalmadı)</small>'}</h4><div class="atklist ${left ? '' : 'spent'}">`);
      byLv[lv].forEach(id => {
        const tag = o.cast && o.cast.always.includes(id) ? ' <i class="tagi">hep hazır</i>' : (o.miSpell === id || o.bonusCantrips.includes(id) ? '<i class="tagi">' + (o.miSpell === id ? 'günde 1 bedava' : 'ırktan') + '</i>' : '');
        lines.push(spellRow(D.SPELLS[id], c, o, ed, tag));
      });
      lines.push(`</div>`);
    });
    if (cast && App.canBuild(c)) lines.push(`<div class="btnrow"><button class="btn" data-sh="editspells">Büyüleri değiştir</button></div>`);
    return lines.join('');
  }
  function allSpells(c, o) {
    const ids = [];
    if (o.cast) ids.push(...(c.cantrips || []), ...(c.spells || []), ...o.cast.always);
    ids.push(...o.bonusCantrips);
    if (o.miSpell) ids.push(o.miSpell);
    ids.push(...(o.extraSpells || []));
    return [...new Set(ids)].filter(id => D.SPELLS[id] && (D.SPELLS[id].lv === 0 || !o.cast || D.SPELLS[id].lv <= Math.max(1, o.cast.maxLv) || o.free[id]));
  }
  function spellSumm(s, c, o) {
    const cs = R.spellCaster(c, o, s.id);
    const dice = R.spellDice(s, o.lvl), cnt = R.spellCount(s, o.lvl, 0);
    if (s.atk) return (cnt > 1 ? cnt + '× ' : '') + sg(cs.atk) + ' isabet, ' + dice + (s.dm ? sg(o.mod[cs.ab]) : '') + (s.id === 'eldritch-blast' && (c.choices.inv || []).includes('agonizing') ? sg(o.mod.cha) : '') + ' ' + D.DT[s.dt];
    if (s.save && s.dmg) return 'DC ' + cs.dc + ' ' + D.ABS[s.save] + ', ' + dice + ' ' + D.DT[s.dt];
    if (s.save) return 'DC ' + cs.dc + ' ' + D.ABS[s.save] + ' kurtarması';
    if (s.auto && s.dmg) return (s.cnt ? s.cnt + '× ' : '') + s.dmg + ' ' + D.DT[s.dt] + ' (ıskalamaz)';
    if (s.heal) return s.heal + (s.hm ? sg(o.mod[cs.ab]) : '') + ' iyileşme';
    if (s.th) return s.th + ' geçici HP';
    if (s.dmg) return '+' + s.dmg + ' ' + D.DT[s.dt];
    if (s.roll) return '+' + s.roll;
    return '';
  }

  // ---------- Atışlar ----------
  function ctxOf(c, o) { return { mod: o.mod, lvl: o.lvl, sneak: o.sneak, pb: o.pb }; }
  // GM'in istediği zar: sonuç, isteğin kimliğiyle gider ki GM kimin başardığını görsün.
  Sh.rollKind = function (c, k, v, ask) {
    const o = R.compute(c);
    const [label, bonus] = k === 'skill' ? [D.SKILLS[v][0], o.skill[v]] : k === 'save' ? [D.ABN[v] + ' kurtarması', o.save[v]] : [D.ABN[v] + ' kontrolü', o.mod[v]];
    App.roll({ who: c.name, label, lines: [App.d20Line(k === 'save' ? 'Kurtarma' : 'Kontrol', bonus)], fx: k === 'save' ? 'radiant' : 'force', ask, cid: c.id });
  };
  function doCheck(c, o, a) { App.roll({ who: c.name, label: D.ABN[a] + ' kontrolü', lines: [App.d20Line('Kontrol', o.mod[a])], fx: 'force' }); }
  function doSave(c, o, a) { App.roll({ who: c.name, label: D.ABN[a] + ' kurtarması', lines: [App.d20Line('Kurtarma', o.save[a])], fx: 'radiant' }); }
  function doSkill(c, o, k) { App.roll({ who: c.name, label: D.SKILLS[k][0], lines: [App.d20Line('Kontrol', o.skill[k])], fx: 'force' }); }
  function doAttack(c, o, k, two) {
    const a = o.attacks.find(x => x.k === k); if (!a) return;
    const t = c.toggles || {};
    const L = App.d20Line('Saldırı', a.atk, o.crit);
    const crit = L.crit && !L.fumble;
    let expr = a.die ? (two && a.vers ? a.vers : a.die) : '';
    let flat = a.die ? a.dm : a.flat;
    if (t.raging && a.ab === 'str' && !a.ranged) flat += o.rageDmg || 2;
    if (two && a.vers && c.choices.fs === 'dueling') flat -= 2;
    expr = (expr ? expr : '') + (flat ? (flat > 0 ? '+' : '') + flat : (expr ? '' : '0'));
    const lines = [L];
    const dmg = App.dmgLine('Hasar', expr, ctxOf(c, o), a.dt, crit, a.gwf);
    lines.push(dmg);
    const extra = [];
    const nc = Object.assign({}, c.toggles || {});
    let changedT = false;
    if (t.sneak && o.sneak && a.fin) { extra.push(['Sinsi Saldırı', o.sneak, a.dt]); nc.sneak = false; changedT = true; }
    if (a.xdmg) extra.push(['Büyülü hasar', a.xdmg[0], a.xdmg[1]]);
    if (t.hm) extra.push(['Avcının İşareti', '1d6', 'force']);
    if (t.df) extra.push(['Tanrısal Lütuf', '1d4', 'radiant']);
    if (t.colossus) extra.push(['Dev Avcısı', '1d8', a.dt]);
    if (L.fumble || L.total < 0) { /* ıska; yine de hasarı göster */ }
    extra.forEach(([n, e, dt]) => lines.push(App.dmgLine(n, e, ctxOf(c, o), dt, crit)));
    if (extra.length) { const tot = lines.slice(1).reduce((s, l) => s + l.total, 0); lines.push({ k: 'Toplam hasar', total: tot, detail: 'isabet ederse' }); }
    App.roll({ who: c.name, label: a.n + (two ? ' (iki el)' : ''), lines, fx: FX.kindFor(a.dt), note: a.mastery ? 'Ustalık, ' + D.MASTERY[a.mastery][0] + ': ' + D.MASTERY[a.mastery][1] : '' });
    if (changedT) { const cc = deep(c); cc.toggles = nc; App.setChar(cc); }
  }
  async function doCast(c, o, id) {
    const s = D.SPELLS[id]; if (!s) return;
    const cs = R.spellCaster(c, o, id);
    let slotLv = 0, useFree = null;
    if (s.lv > 0) {
      const freeK = o.free[id] || null;
      const freeRes = freeK && o.res.find(r => r.k === freeK);
      if (freeRes && resLeft(c, freeRes) > 0 && await App.confirm(s.n + ' yap', freeRes.n + ' hakkını kullanıp slotsuz yapabilirsin (' + resLeft(c, freeRes) + ' hak kaldı).', 'Slotsuz yap').catch(() => false)) {
        useFree = freeK; slotLv = s.lv;
      } else {
        const slots = o.cast ? o.cast.slots : {};
        const avail = Object.keys(slots).map(Number).filter(L => L >= s.lv && (slots[L] - (+(c.slots || {})[L] || 0)) > 0);
        if (!avail.length) { App.toast('Boş büyü slotun yok. Dinlenince dolar; GM izin verirse slot dairelerine dokunup düzeltebilirsin.', 'err'); return; }
        slotLv = avail[0];
        if (avail.length > 1) {
          const pick = await pickSlot(s, avail); if (!pick) return; slotLv = pick;
        }
      }
    }
    // Pencere açıkken başkası (ör. GM) karakteri değiştirmiş olabilir: en güncel halinden devam et.
    if (!S.chars[c.id]) return;
    c = S.chars[c.id]; o = R.compute(c);
    const cc = deep(c);
    if (useFree) useRes(cc, useFree);
    else if (s.lv > 0) { cc.slots = Object.assign({}, cc.slots); cc.slots[slotLv] = (+cc.slots[slotLv] || 0) + 1; }
    const up = Math.max(0, slotLv - s.lv);
    const ctx = ctxOf(c, o);
    const lines = []; let fx = s.dt ? FX.kindFor(s.dt) : 'force';
    const upExpr = (base, per) => base + (up && per ? '+' + R.parse(per).terms.map(t => (t.n * up) + 'd' + t.d).join('+') + (R.parse(per).flat ? '+' + R.parse(per).flat * up : '') : '');
    let dmgExpr = s.dmg ? upExpr(R.spellDice(s, o.lvl), s.up) : null;
    if (dmgExpr && s.dm) dmgExpr += sg(o.mod[cs.ab]).replace('−', '-');
    if (id === 'eldritch-blast' && (c.choices.inv || []).includes('agonizing')) dmgExpr += '+' + o.mod.cha;
    const n = R.spellCount(s, o.lvl, up);
    if (s.atk) {
      for (let i = 0; i < n; i++) {
        const L = App.d20Line(n > 1 ? (i + 1) + '. ışın' : 'Büyü saldırısı', cs.atk);
        lines.push(L);
        lines.push(App.dmgLine('Hasar', dmgExpr, ctx, s.dt, L.crit && !L.fumble));
      }
    } else if (s.save) {
      lines.push({ k: D.ABN[s.save] + ' kurtarması', total: cs.dc, detail: 'DC (hedef bunu tutturmalı)' });
      if (dmgExpr) lines.push(App.dmgLine('Hasar', dmgExpr, ctx, s.dt));
    } else if (s.auto && dmgExpr) {
      let tot = 0; const dets = [];
      for (let i = 0; i < (s.cnt ? n : 1); i++) { const l = App.dmgLine('Hasar', dmgExpr, ctx, s.dt); tot += l.total; dets.push(l.total); }
      lines.push({ k: s.cnt ? n + ' ok toplam' : 'Hasar', total: tot, detail: dets.length > 1 ? dets.join(' + ') : '', dt: s.dt });
    } else if (s.heal) {
      let e = upExpr(s.heal, s.up); if (s.hm) e += sg(o.mod[cs.ab]).replace('−', '-');
      const life = c.cls === 'cleric' && o.lvl >= 3 ? 2 + slotLv : 0;
      if (life) e += '+' + life;
      lines.push(App.dmgLine('İyileşme', e, ctx, 'heal')); fx = 'heal';
    } else if (s.th) {
      const e = s.th + (up && s.up ? '+' + (+s.up * up) : '');
      const l = App.dmgLine('Geçici HP', e, ctx, null); lines.push(l); fx = 'force';
      cc.hp.temp = Math.max(+cc.hp.temp || 0, l.total);
    } else if (s.dmg) {
      lines.push(App.dmgLine('Ek hasar', dmgExpr, ctx, s.dt));
    } else if (s.roll) {
      lines.push(App.dmgLine(s.n, s.roll, ctx, null)); fx = 'radiant';
    } else {
      lines.push({ k: 'Büyü yapıldı', total: '✦', detail: '' });
    }
    if (s.dmg2) lines.push(App.dmgLine(s.save2 ? D.ABN[s.save2] + ' kurtarması DC ' + cs.dc + ', ek hasar' : 'Ek hasar', upExpr(s.dmg2[0], s.up2), ctx, s.dmg2[1]));
    if (id === 'hunters-mark') { cc.toggles = Object.assign({}, cc.toggles, { hm: true }); }
    if (id === 'divine-favor') { cc.toggles = Object.assign({}, cc.toggles, { df: true }); }
    if (id === 'mage-armor') cc.mageArmor = true;
    if (s.c && !cc.cond.includes('concentrating')) cc.cond.push('concentrating');
    App.roll({ who: c.name, label: s.n + (slotLv ? ' (' + slotLv + '. seviye)' : ''), lines, fx, note: (s.half ? 'Kurtaran yarı hasar alır. ' : '') + s.d });
    if (JSON.stringify(cc) !== JSON.stringify(c)) App.setChar(cc);
  }
  function pickSlot(s, avail) {
    return App.dialog(`<form method="dialog" class="dlg"><h3>${esc(s.n)}</h3><p>Hangi seviye slotu kullanacaksın? Yüksek slot daha güçlü yapar.</p><div class="btnrow">${avail.map(L => `<button class="btn primary" value="${L}">${L}. seviye slot</button>`).join('')}</div><div class="btnrow end"><button class="btn" value="">Vazgeç</button></div></form>`).then(v => +v || 0);
  }

  // ---------- Kağıt olayları ----------
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-sh]'); if (!b) return;
    if (b.tagName === 'BUTTON' && b.closest('summary')) e.preventDefault();
    const a = b.dataset.sh;
    if (a === 'new') return App.canBuild(null) ? App.Wizard.start() : App.toast('GM karakter oluşturmayı kapatmış.', 'err');
    if (a === 'sec') { S.ui.sec = b.dataset.k; Sh.render(); const n = $('#tab-sheet .sectabs'); if (n && b.closest('.vitals,.sh-head')) n.scrollIntoView({ block: 'nearest' }); return; }
    if (a === 'pick') { S.ui.charId = b.dataset.id; Sh.render(); App.renderHud(); return; }
    const c = S.chars[S.ui.charId]; if (!c) return;
    const o = R.compute(c);
    const ed = App.canEditChar(c);
    if (!ed && !['check', 'save', 'skill'].includes(a)) return;
    const cc = deep(c);
    switch (a) {
      case 'edit': if (App.canBuild(c)) App.Wizard.open(c); break;
      case 'editspells': if (App.canBuild(c)) App.Wizard.open(c, 'spells'); break;
      case 'look': if (App.canBuild(c)) App.Wizard.open(c, 'look'); break;
      case 'fill': if (App.canBuild(c)) { R.autoFill(cc); App.setChar(cc); App.toast('Eksikler önerilenlerle tamamlandı.'); } break;
      case 'ready': cc.ready = !c.ready; App.setChar(cc); App.toast(cc.ready ? 'GM hazır olduğunu görüyor.' : 'Hazır işareti kalktı.'); break;
      case 'levelup': {
        if (!App.canBuild(c) || o.lvl >= (D.MAX_LEVEL || 5)) break;
        const L = o.lvl + 1, news = o.cl.feats.filter(f => f.lv === L).map(f => f.n);
        const v = await App.dialog(`<form method="dialog" class="dlg"><h3>${esc(c.name)}: seviye ${L}</h3><p>Canın artar${news.length ? ' ve şunlar gelir: <b>' + news.map(esc).join(', ') + '</b>' : ''}.</p><p class="muted small">Yeni büyü ya da özellik seçmen gerekirse site önerilenleri seçebilir.</p><div class="btnrow end"><button value="" class="btn">Vazgeç</button><button value="self" class="btn">Kendim seçeyim</button><button value="auto" class="btn primary">Seviye atla</button></div></form>`);
        if (!v || !S.chars[c.id]) break;
        const x = deep(S.chars[c.id]), was = R.compute(x).maxHp; x.level = L; if (v === 'auto') R.autoFill(x); if (x.hp.cur != null) x.hp.cur += R.compute(x).maxHp - was;
        App.setChar(x); App.toast('Seviye ' + L + ' oldun!'); if (v === 'self') App.Wizard.open(S.chars[c.id], R.missing(x).length ? 'skills' : ''); break;
      }
      case 'hpq': Sh.applyHp(cc, +b.dataset.n); App.setChar(cc); break;
      case 'place': {
        // Zaten haritadaysa ikinci token açma (ekran eski kalmış olabilir).
        if (Object.values(S.toks).some(t => t.charId === c.id)) { App.showTab('board'); App.toast('Tokenın zaten haritada.'); Sh.render(); break; }
        App.placeChar(c); App.showTab('board'); App.toast('Tokenın haritada. Sürükleyerek yürü.'); break;
      }
      case 'locate': { const t = Object.values(S.toks).find(x => x.charId === c.id); App.showTab('board'); if (t) App.Board.focusTok(t.id); break; }
      case 'init': App.rollInitFor(c); break;
      case 'delete': if (await App.confirm('Karakteri sil?', (c.name || 'Bu karakter') + ' ve haritadaki tokenı silinecek.', 'Sil')) { App.delChar(c.id); S.ui.charId = null; } break;
      case 'owner': {
        const opts = App.players().filter(([, p]) => p.role !== 'gm');
        const v = await App.dialog(`<form method="dialog" class="dlg"><h3>Bu karakter kimin?</h3><p>Seçtiğin oyuncu bu karakteri kendi telefonundan yönetebilir.</p><div class="btnrow col">${opts.map(([pid, p]) => `<button class="btn" value="${pid}">${esc(p.name)}${App.isOn(p) ? '' : ' (şu an yok)'}</button>`).join('')}<button class="btn" value="__free">Boşta (isteyen oyuncu seçsin)</button><button class="btn" value="__npc">NPC (GM yönetir)</button></div><div class="btnrow end"><button class="btn ghost" value="">Vazgeç</button></div></form>`);
        if (!v || !S.chars[c.id]) break;
        const x = deep(S.chars[c.id]); if (v === '__npc') { x.owner = null; x.ownerName = ''; x.npc = true; } else if (v === '__free') { x.owner = null; x.npc = false; } else { x.owner = v; x.ownerName = (S.pres[v] || {}).name || ''; x.npc = false; } App.setChar(x); break;
      }
      case 'dmg': case 'heal': case 'temp': {
        const inp = $('[data-sh-in="amt"]', b.closest('.hpbox') || document), amt = Math.abs(parseInt((inp || {}).value, 10) || 0); if (inp) { inp.value = ''; inp.blur(); }
        if (!amt) { App.toast('Önce miktarı yaz.', 'err'); break; }
        if (a === 'temp') cc.hp.temp = Math.max(+cc.hp.temp || 0, amt); else Sh.applyHp(cc, a === 'dmg' ? -amt : amt);
        App.setChar(cc); break;
      }
      case 'ds': case 'df': { const k = a === 'ds' ? 's' : 'f'; const i = +b.dataset.i; cc.death[k] = cc.death[k] >= i ? i - 1 : i; App.setChar(cc); break; }
      case 'deathroll': {
        const r = R.d20(0, '', 20);
        let note = r.nat >= 10 ? 'Başarı' : 'Başarısızlık';
        if (r.nat === 20) { note = 'Doğal 20: 1 HP ile ayağa kalkarsın!'; cc.hp.cur = 1; cc.death = { s: 0, f: 0 }; cc.cond = cc.cond.filter(x => x !== 'unconscious'); }
        else if (r.nat === 1) { cc.death.f = Math.min(3, cc.death.f + 2); note = 'Doğal 1: iki başarısızlık sayılır.'; }
        else if (r.nat >= 10) cc.death.s = Math.min(3, cc.death.s + 1); else cc.death.f = Math.min(3, cc.death.f + 1);
        if (cc.death.s >= 3) note += ' · 3 başarı: dengedesin.';
        if (cc.death.f >= 3) note += ' · 3 başarısızlık: karakter öldü.';
        App.roll({ who: c.name, label: 'Ölüm kurtarma zarı', lines: [{ k: 'd20', total: r.nat, detail: note, crit: r.nat === 20, fumble: r.nat === 1 }], fx: r.nat >= 10 ? 'radiant' : 'necrotic' });
        App.setChar(cc); break;
      }
      case 'check': doCheck(c, o, b.dataset.a); break;
      case 'save': doSave(c, o, b.dataset.a); break;
      case 'skill': doSkill(c, o, b.dataset.k); break;
      case 'atk': doAttack(c, o, b.dataset.k, !!b.dataset.two); break;
      case 'breath': {
        const r = o.res.find(x => x.k === 'breath');
        if (r && resLeft(c, r) <= 0) { App.toast('Nefes Silahı hakkın bitti (uzun dinlenmede dolar).', 'err'); break; }
        useRes(cc, 'breath');
        App.roll({ who: c.name, label: 'Nefes Silahı', lines: [{ k: 'Çeviklik kurtarması', total: o.breath.dc, detail: 'DC' }, App.dmgLine('Hasar', o.breath.dice, {}, o.breath.dt)], fx: FX.kindFor(o.breath.dt), note: 'Kurtaran yarı hasar alır.' });
        App.setChar(cc); break;
      }
      case 'cast': e.preventDefault(); doCast(c, o, b.dataset.id); break;
      case 'froll': {
        e.preventDefault();
        const f = o.feats.find(x => x.n === b.dataset.n); if (!f || !f.roll) break;
        const k = USE[f.n.replace(/ \(.*\)/, '')] || USE[f.roll.label];
        const r = k && o.res.find(x => x.k === k);
        if (r && resLeft(c, r) <= 0) { App.toast(r.n + ' hakkın kalmadı.', 'err'); break; }
        if (r) useRes(cc, k);
        if (c.species === 'goliath' && f.n.startsWith('Dev Soyu')) { const g = o.res.find(x => x.k === 'giant'); if (g && resLeft(c, g) <= 0) { App.toast('Dev Soyu hakkın kalmadı.', 'err'); break; } useRes(cc, 'giant'); }
        const line = App.dmgLine(f.roll.heal ? 'İyileşme' : 'Sonuç', f.roll.dice, ctxOf(c, o), f.roll.heal ? 'heal' : f.roll.dt || null);
        if (f.roll.heal) Sh.applyHp(cc, line.total);
        App.roll({ who: c.name, label: f.roll.label || f.n, lines: [line], fx: f.roll.heal ? 'heal' : FX.kindFor(f.roll.dt) });
        App.setChar(cc); break;
      }
      case 'res': {
        const r = o.res.find(x => x.k === b.dataset.k); if (!r) break;
        const i = +b.dataset.i; const left = resLeft(c, r);
        cc.res = Object.assign({}, cc.res); cc.res[r.k] = i < left ? r.max - i : r.max - i - 1;
        App.setChar(cc); break;
      }
      case 'pool': {
        const r = o.res.find(x => x.k === b.dataset.k); if (!r) break;
        const v = await App.prompt(r.n, 'Kaç puan harcıyorsun? (kalan ' + resLeft(c, r) + ')', '', 'number');
        const n = Math.max(0, Math.min(resLeft(c, r), parseInt(v, 10) || 0)); if (!n) break;
        const x = deep(S.chars[c.id]); useRes(x, r.k, n); App.setChar(x);
        if (r.k === 'loh') App.roll({ who: c.name, label: 'Şifa Eli', lines: [{ k: 'İyileşme', total: n, detail: 'havuzdan', dt: 'heal' }], fx: 'heal' });
        break;
      }
      case 'slot': {
        const lv = b.dataset.lv, i = +b.dataset.i; const n = o.cast.slots[lv]; const used = +(c.slots || {})[lv] || 0; const left = n - used;
        cc.slots = Object.assign({}, cc.slots); cc.slots[lv] = i < left ? n - i : n - i - 1; App.setChar(cc); break;
      }
      case 'cond': { const k = b.dataset.k; cc.cond = cc.cond.includes(k) ? cc.cond.filter(x => x !== k) : cc.cond.concat(k); App.setChar(cc); break; }
      case 'insp': cc.insp = !cc.insp; App.setChar(cc); break;
      case 'short': {
        const left = o.lvl - (+cc.hdUsed || 0);
        let heal = 0;
        if (left > 0 && curHp(c, o) < o.maxHp) {
          const v = await App.prompt('Kısa dinlenme', `Kaç can zarı (d${o.hd}) harcayacaksın? Her biri d${o.hd} ${sg(o.mod.con)} iyileştirir. Kalan: ${left}`, '1', 'number');
          if (v === null) break;
          const n = Math.max(0, Math.min(left, parseInt(v, 10) || 0));
          if (n) {
            const l = App.dmgLine('İyileşme', n + 'd' + o.hd + (o.mod.con ? (o.mod.con > 0 ? '+' : '') + o.mod.con * n : ''), {}, 'heal');
            heal = Math.max(n, l.total); App.roll({ who: c.name, label: 'Kısa dinlenme', lines: [Object.assign(l, { total: heal })], fx: 'heal' });
            cc.hdUsed = (+cc.hdUsed || 0) + n;
          }
        }
        const x = deep(S.chars[c.id]); x.hdUsed = cc.hdUsed; if (heal) Sh.applyHp(x, heal);
        x.res = Object.assign({}, x.res);
        o.res.forEach(r => { if (r.rest === 'short') x.res[r.k] = 0; else if (r.short) x.res[r.k] = Math.max(0, (+x.res[r.k] || 0) - r.short); });
        if (o.cast && o.cast.type === 'pact') x.slots = {};
        App.setChar(x); App.toast('Kısa dinlenme bitti.'); break;
      }
      case 'long': {
        if (!await App.confirm('Uzun dinlenme?', 'Can, büyü slotları ve tüm haklar dolar.', 'Dinlen')) break;
        App.setChar(Sh.longRest(deep(S.chars[c.id]))); App.toast('Uzun dinlenme bitti: her şey doldu.'); break;
      }
    }
  });
  Sh.longRest = function (x) {
    x.hp.cur = null; x.hp.temp = 0; x.slots = {}; x.res = {}; x.hdUsed = 0; x.death = { s: 0, f: 0 };
    x.cond = x.cond.filter(k => k !== 'unconscious' && k !== 'concentrating'); x.mageArmor = false;
    x.toggles = {}; if (x.species === 'human') x.insp = true;
    return x;
  };
  let noteT = 0;
  document.addEventListener('change', e => {
    const b = e.target.closest('[data-sh-in]'); if (!b) return;
    const c = S.chars[S.ui.charId]; if (!c || !App.canEditChar(c)) return;
    const k = b.dataset.shIn; const cc = deep(c);
    if (k === 'amt') return;
    if (k.startsWith('tg-')) { cc.toggles = Object.assign({}, cc.toggles); const t = k.slice(3); cc.toggles[t] = b.checked;
      if (t === 'raging' && b.checked) { const o = R.compute(c); const r = o.res.find(x => x.k === 'rage'); if (r && resLeft(c, r) <= 0) { App.toast('Öfke hakkın kalmadı.', 'err'); cc.toggles.raging = false; } else useRes(cc, 'rage'); }
      if ((t === 'hm' || t === 'df') && !b.checked) cc.cond = cc.cond.filter(x => x !== 'concentrating' || t === 'df');
    }
    else if (k === 'mageArmor') cc[k] = b.checked;
    else if (k === 'acBonus' || k === 'gold') cc[k] = Math.max(-99, Math.min(999999, parseInt(b.value, 10) || 0));
    else if (k === 'items' || k === 'notes') cc[k] = b.value.slice(0, 5000);
    else return;
    clearTimeout(noteT);
    b.blur && k !== 'items' && k !== 'notes' && b.blur();
    App.setChar(cc);
  });
  document.addEventListener('input', e => {
    const b = e.target.closest('[data-sh-in="notes"],[data-sh-in="items"]'); if (!b) return;
    const c = S.chars[S.ui.charId]; if (!c || !App.canEditChar(c)) return;
    clearTimeout(noteT);
    noteT = setTimeout(() => { const cc = deep(S.chars[c.id]); cc[b.dataset.shIn] = b.value.slice(0, 5000); App.setChar(cc, true); }, 900);
  });

})();
