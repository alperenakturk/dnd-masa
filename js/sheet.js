/* Karakter kağıdı ve karakter oluşturma sihirbazı */
(function () {
  const App = window.App, D = window.D, R = window.R;
  const { $, $$, esc, deep, uid } = App;
  const S = App.S;
  const Sh = App.Sheet = {};
  const sg = R.sign;
  const CT = { A: 'Aksiyon', B: 'Bonus aksiyon', T: 'Tepki' };
  const USE = { 'Kesici Sözler': 'binsp', 'Ozan İlhamı': 'binsp', 'Taktik Zihin': 'sw', 'Toprağın Yardımı': 'ws', 'İkinci Soluk': 'sw', 'Tanrısal Kıvılcım': 'cd', 'Doğaüstü Metabolizma': 'um' };
  const FREE = { 'hunters-mark': 'fe' };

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
    return JSON.stringify([c.id, onMap, p ? p.name : '', Object.keys(S.chars).length, owners]);
  }
  Sh.stale = () => { const el = document.getElementById('tab-sheet'); return !!el && el.dataset.sig !== extSig(); };
  Sh.render = function () {
    const el = $('#tab-sheet'); if (!el) return;
    if (el.contains(document.activeElement) && document.activeElement.matches('input,textarea,select')) { pending = true; return; }
    pending = false;
    const vis = visibleChars();
    const c = currentChar();
    const picker = (vis.length > 1 || App.isGM()) ? `<div class="charpick">${vis.map(x => `<button class="chip ${c && x.id === c.id ? 'on' : ''}" data-sh="pick" data-id="${x.id}">${esc(x.name || 'İsimsiz')}${App.isGM() && x.owner && S.pres[x.owner] ? ' · ' + esc(S.pres[x.owner].name || '') : ''}</button>`).join('')}<button class="chip add" data-sh="new">+ Yeni karakter</button></div>` : '';
    if (!c) {
      el.innerHTML = `<div class="pane-pad">${picker}<div class="empty-hero">${App.logo()}<h2>${App.isGM() ? 'Henüz karakter yok' : 'Karakterini oluştur'}</h2>
        <p>${App.isGM() ? 'Oyuncular kendi karakterlerini oluşturur. İstersen sen de birini onlar için ya da bir NPC olarak oluşturabilirsin.' : 'Sınıf, tür ve geçmiş seç; gerisini site hesaplar. Her seçeneğin yanında kısa bir açıklama var. 5 dakika sürer.'}</p>
        <button class="btn primary big" data-sh="new">Karakter oluştur</button></div></div>`;
      el.dataset.sig = extSig(); return;
    }
    const o = R.compute(c);
    const ed = App.canEditChar(c);
    const hp = curHp(c, o);
    const onMap = Object.values(S.toks).some(t => t.charId === c.id);
    const t = c.toggles || {};
    // Açık açıklamalar (büyü/özellik) başkasının zar atışıyla kapanmasın.
    const keyOf = d => (d.querySelector('summary > :first-child') || d).textContent.trim().slice(0, 40);
    const wasOpen = el.dataset.cid === c.id ? new Set($$('details[open]', el).map(keyOf)) : new Set();
    el.innerHTML = `<div class="pane-pad sheet ${ed ? '' : 'ro'}">${picker}
      <section class="sh-head">
        <img class="sh-av" src="${App.avatarURL(c)}" alt="">
        <div class="sh-id"><h2>${esc(c.name || 'İsimsiz')}</h2>
          <p>Seviye ${o.lvl} ${esc(o.sp.n)}${c.lineage && o.sp.lineages && o.sp.lineages[c.lineage] ? ' (' + esc(o.sp.lineages[c.lineage][0]) + ')' : ''} ${esc(o.cl.n)}${o.lvl >= 3 ? ' · ' + esc(o.cl.sub.replace(/ \(.*\)/, '')) : ''}</p>
          <p class="muted small">${esc(o.bg.n)}${App.isGM() ? ' · ' + (c.owner ? 'Oyuncu: ' + esc((S.pres[c.owner] && S.pres[c.owner].name) || c.ownerName || '?') : 'NPC / GM') : ''}</p></div>
      </section>
      ${ed ? `<div class="btnrow tight">
        <button class="btn" data-sh="edit">Düzenle</button>
        ${onMap ? '<button class="btn" data-sh="locate">Haritada göster</button>' : '<button class="btn primary" data-sh="place">Haritaya koy</button>'}
        <button class="btn" data-sh="init">İnisiyatif at</button>
        ${App.isGM() ? '<button class="btn" data-sh="owner">Sahibi…</button><button class="btn danger-q" data-sh="delete">Sil</button>' : ''}
      </div>` : ''}
      <section class="vitals">
        <div class="hpbox ${hp === 0 ? 'down' : hp <= o.maxHp / 4 ? 'low' : ''}">
          <span class="lbl">Can (HP)</span>
          <div class="hpnum"><b>${hp}</b><span>/ ${o.maxHp}</span>${+c.hp.temp ? `<em title="Geçici HP">+${+c.hp.temp}</em>` : ''}</div>
          ${ed ? `<div class="hpctl"><input type="number" inputmode="numeric" min="0" max="999" data-sh-in="amt" placeholder="Miktar" aria-label="HP miktarı">
            <button class="btn dmg" data-sh="dmg">Hasar</button><button class="btn heal" data-sh="heal">İyileş</button><button class="btn ghost" data-sh="temp" title="Geçici HP ver">Geçici</button></div>` : ''}
        </div>
        <div class="stat"><span class="lbl">Zırh (AC)</span><b>${o.ac}</b><small>${esc(o.acNote)}</small></div>
        <div class="stat tap" data-sh="init" role="button" tabindex="0"><span class="lbl">İnisiyatif</span><b>${sg(o.init)}</b><small>${o.initAdv ? 'avantajlı' : 'dokun: at'}</small></div>
        <div class="stat"><span class="lbl">Hız</span><b>${String(o.speed).replace('.', ',')} m</b><small>${Math.floor(o.speed / 1.5)} kare</small></div>
        <div class="stat"><span class="lbl">Pasif Algı</span><b>${o.passive}</b><small>${o.dv ? 'Karanlıkta ' + o.dv + ' m' : 'Karanlıkta göremez'}</small></div>
      </section>
      ${hp === 0 ? `<section class="death"><b>Ölüm kurtarma zarları</b><p class="small">Sıran gelince d20 at: 10+ başarı, 9- başarısızlık. 3 başarı = dengede kalırsın, 3 başarısızlık = ölürsün. Doğal 20: 1 HP ile kalkarsın.</p>
        <div class="dsr"><span>Başarı</span>${[0, 1, 2].map(i => `<button class="pip ${c.death.s > i ? 'on ok' : ''}" data-sh="ds" data-i="${i + 1}" aria-label="Başarı ${i + 1}"></button>`).join('')}
        <span>Başarısız</span>${[0, 1, 2].map(i => `<button class="pip ${c.death.f > i ? 'on bad' : ''}" data-sh="df" data-i="${i + 1}" aria-label="Başarısızlık ${i + 1}"></button>`).join('')}
        ${ed ? '<button class="btn" data-sh="deathroll">Ölüm zarı at</button>' : ''}</div></section>` : ''}
      <div class="adv-row" data-advbox></div>
      <section class="abil">${D.ABIL.map(([k, n, s]) => `<div class="ab">
        <button class="ab-main" data-sh="check" data-a="${k}" title="${esc(n)} kontrolü at"><span class="ab-n">${n}</span><b>${sg(o.mod[k])}</b><small>${o.score[k]}</small></button>
        <button class="ab-save ${o.saveProf.has(k) ? 'prof' : ''}" data-sh="save" data-a="${k}" title="${esc(n)} kurtarma atışı">Kurtarma ${sg(o.save[k])}</button></div>`).join('')}</section>
      <p class="muted small hint">Dokun: zar atılır, sonucu herkes görür. Ⓟ = yetkin (yeterlik bonusu +2 eklenir).</p>

      <h3 class="sec">Saldırılar</h3>
      ${toggleRow(c, o)}
      <div class="atklist">${o.attacks.map(a => `<div class="atk">
        <button class="atk-main" data-sh="atk" data-k="${a.k}"><span class="atk-n">${esc(a.n)}${a.mastery ? ` <i class="mast" title="${esc(D.MASTERY[a.mastery][1])}">${esc(D.MASTERY[a.mastery][0])}</i>` : ''}</span>
          <span class="atk-b">${sg(a.atk)}</span><span class="atk-d">${a.die ? esc(a.die) + (a.dm ? sg(a.dm) : '') : a.flat} ${esc(D.DT[a.dt])}</span></button>
        ${a.vers ? `<button class="btn ghost small" data-sh="atk" data-k="${a.k}" data-two="1" title="İki elle: ${a.vers}">2 el</button>` : ''}
        <small class="atk-r">${esc(a.range)}${a.prof ? '' : ' · yetkin değil'}</small></div>`).join('')}
        ${o.breath ? `<div class="atk"><button class="atk-main" data-sh="breath"><span class="atk-n">Nefes Silahı</span><span class="atk-b">DC ${o.breath.dc}</span><span class="atk-d">1d10 ${esc(D.DT[o.breath.dt])}</span></button><small class="atk-r">4,5 m koni / 9 m çizgi · Çeviklik kurtarması</small></div>` : ''}
      </div>
      ${spellSection(c, o, ed)}
      <h3 class="sec">Özellikler</h3>
      ${o.res.length ? `<div class="reslist">${o.res.map(r => resRow(c, r, ed)).join('')}</div>` : ''}
      <div class="featlist">${o.feats.map(f => `<details class="feat"><summary><b>${esc(f.n)}</b><small>${esc(f.src)}</small>${f.roll ? `<button class="btn ghost small" data-sh="froll" data-n="${esc(f.n)}">At</button>` : ''}</summary><p>${esc(f.d)}</p></details>`).join('')}</div>
      <h3 class="sec">Beceriler</h3>
      <div class="skills">${Object.entries(D.SKILLS).map(([k, s]) => `<button class="sk ${o.prof.has(k) ? 'prof' : ''} ${o.exp.has(k) ? 'exp' : ''}" data-sh="skill" data-k="${k}" title="${esc(s[2])}"><span>${o.exp.has(k) ? 'Ⓤ' : o.prof.has(k) ? 'Ⓟ' : ''}</span>${esc(s[0])} <small>${D.ABS[s[1]]}</small><b>${sg(o.skill[k])}</b></button>`).join('')}</div>
      <h3 class="sec">Durum</h3>
      <div class="chips">${Object.keys(D.CONDITIONS).map(k => `<button class="chip ${c.cond.includes(k) ? 'on' : ''}" data-sh="cond" data-k="${k}" title="${esc(D.CONDITIONS[k][1])}" ${ed ? '' : 'disabled'}>${esc(D.CONDITIONS[k][0])}</button>`).join('')}
        <button class="chip ${c.insp ? 'on gold' : ''}" data-sh="insp" title="Kahramanlık İlhamı: bir zarı yeniden atma hakkı" ${ed ? '' : 'disabled'}>İlham</button></div>
      ${c.cond.length ? `<ul class="condnotes">${c.cond.map(k => `<li><b>${esc((D.CONDITIONS[k] || [k])[0])}:</b> ${esc((D.CONDITIONS[k] || ['', ''])[1])}</li>`).join('')}</ul>` : ''}
      <h3 class="sec">Envanter</h3>
      <div class="inv">
        <label>Zırh<select data-sh-in="armor" ${ed ? '' : 'disabled'}>${Object.entries(D.ARMOR).map(([k, a]) => `<option value="${k}" ${c.armor === k ? 'selected' : ''}>${esc(a[0])}${a[3] && k !== 'none' ? ' (AC ' + a[3] + (a[4] === null ? ' + ÇEV' : a[4] ? ' + ÇEV en çok 2' : '') + ')' : ''}</option>`).join('')}</select></label>
        <label class="check"><input type="checkbox" data-sh-in="shield" ${c.shield ? 'checked' : ''} ${ed ? '' : 'disabled'}> Kalkan (+2 AC)</label>
        ${o.cast || (c.choices.inv || []).includes('armor') || o.bonusCantrips.length ? `<label class="check"><input type="checkbox" data-sh-in="mageArmor" ${c.mageArmor ? 'checked' : ''} ${ed ? '' : 'disabled'}> Büyü Zırhı aktif (AC 13 + ÇEV)</label>` : ''}
        <label>Ek AC (büyülü eşya vb.)<input type="number" min="-5" max="10" data-sh-in="acBonus" value="${+c.acBonus || 0}" ${ed ? '' : 'disabled'}></label>
        <div class="wlist"><span class="lbl">Silahlar</span>${(c.weapons || []).map((k, i) => `<span class="chip">${esc((D.WEAPONS[k] || [k])[0])}${ed ? `<button class="x" data-sh="wdel" data-i="${i}" aria-label="Kaldır">✕</button>` : ''}</span>`).join('')}
          ${ed ? `<select data-sh-in="wadd" aria-label="Silah ekle"><option value="">+ Silah ekle</option>${Object.entries(D.WEAPONS).map(([k, w]) => `<option value="${k}">${esc(w[0])} (${w[4]})</option>`).join('')}</select>` : ''}</div>
        <label>Eşyalar<textarea rows="3" data-sh-in="items" ${ed ? '' : 'disabled'}>${esc(c.items)}</textarea></label>
        <label>Altın (GP)<input type="number" min="0" max="999999" data-sh-in="gold" value="${+c.gold || 0}" ${ed ? '' : 'disabled'}></label>
      </div>
      <h3 class="sec">Notlar</h3>
      <textarea class="notes" rows="5" data-sh-in="notes" placeholder="Hikâyen, ipuçları, isimler…" ${ed ? '' : 'disabled'}>${esc(c.notes)}</textarea>
      ${ed ? `<h3 class="sec">Dinlenme</h3><div class="btnrow"><button class="btn" data-sh="short">Kısa dinlenme (1 saat)</button><button class="btn" data-sh="long">Uzun dinlenme (8 saat)</button></div>
        <p class="muted small">Kısa: can zarı harcayıp iyileşirsin, bazı haklar dolar. Uzun: her şey dolar.</p>` : ''}
    </div>`;
    el.dataset.cid = c.id; el.dataset.sig = extSig();
    if (wasOpen.size) $$('details', el).forEach(d => { if (wasOpen.has(keyOf(d))) d.open = true; });
    App.renderAdv();
  };
  let pending = false;
  document.addEventListener('focusout', () => setTimeout(() => { if (pending && !$('#tab-sheet').contains(document.activeElement)) Sh.render(); }, 50));

  function toggleRow(c, o) {
    const t = c.toggles || {}; const out = [];
    if (c.cls === 'barbarian') out.push(`<label class="tg ${t.raging ? 'on' : ''}"><input type="checkbox" data-sh-in="tg-raging" ${t.raging ? 'checked' : ''}> Öfkeli (+2 hasar)</label>`);
    if (o.sneak) out.push(`<label class="tg ${t.sneak ? 'on' : ''}"><input type="checkbox" data-sh-in="tg-sneak" ${t.sneak ? 'checked' : ''}> Sonraki vuruşa Sinsi Saldırı (+${o.sneak})</label>`);
    if (t.hm) out.push(`<label class="tg on"><input type="checkbox" data-sh-in="tg-hm" checked> Avcının İşareti (+1d6)</label>`);
    if (t.df) out.push(`<label class="tg on"><input type="checkbox" data-sh-in="tg-df" checked> Tanrısal Lütuf (+1d4)</label>`);
    if (t.prey || (c.cls === 'ranger' && o.lvl >= 3 && c.choices.prey === 'colossus')) out.push(`<label class="tg ${t.colossus ? 'on' : ''}"><input type="checkbox" data-sh-in="tg-colossus" ${t.colossus ? 'checked' : ''}> Dev Avcısı (+1d8, canı eksik hedef)</label>`);
    if (c.cls === 'fighter' && o.lvl >= 1 && false) out.push('');
    return out.length ? `<div class="toggles">${out.join('')}</div>` : '';
  }
  function resRow(c, r, ed) {
    const used = +(c.res || {})[r.k] || 0; const left = Math.max(0, r.max - used);
    const rest = r.rest === 'short' ? 'kısa dinlenmede dolar' : r.short ? 'kısa dinlenmede ' + r.short + ' geri' : 'uzun dinlenmede dolar';
    if (r.pool || r.max > 6) return `<div class="res"><span class="res-n">${esc(r.n)}</span><span class="pool"><b>${left}</b>/${r.max}</span>${ed ? `<button class="btn ghost small" data-sh="pool" data-k="${r.k}">Harca</button>` : ''}<small>${rest}</small></div>`;
    return `<div class="res"><span class="res-n">${esc(r.n)}</span><span class="pips">${Array.from({ length: r.max }, (_, i) => `<button class="pip ${i < left ? 'on' : ''}" data-sh="res" data-k="${r.k}" data-i="${i}" aria-label="${esc(r.n)} hakkı ${i + 1}" ${ed ? '' : 'disabled'}></button>`).join('')}</span><small>${rest}</small></div>`;
  }

  function spellSection(c, o, ed) {
    const ids = allSpells(c, o);
    if (!ids.length) return '';
    const cast = o.cast;
    const slots = cast ? cast.slots : {};
    const lines = [];
    lines.push(`<h3 class="sec">Büyüler</h3>`);
    const caster = cast || o.innate;
    lines.push(`<div class="spellhead"><span>Büyü saldırısı <b>${sg(caster.atk)}</b></span><span>Kurtarma zorluğu (DC) <b>${caster.dc}</b></span><span class="muted small">${D.ABN[caster.ab]} ile</span></div>`);
    if (cast && Object.keys(slots).length) {
      lines.push(`<div class="slots">${Object.entries(slots).map(([lv, n]) => { const used = +(c.slots || {})[lv] || 0; return `<div class="slotrow"><span>${lv}. seviye slot${cast.type === 'pact' ? ' (pakt)' : ''}</span><span class="pips">${Array.from({ length: n }, (_, i) => `<button class="pip ${i < n - used ? 'on' : ''}" data-sh="slot" data-lv="${lv}" data-i="${i}" aria-label="${lv}. seviye slot ${i + 1}" ${ed ? '' : 'disabled'}></button>`).join('')}</span></div>`; }).join('')}
        <p class="muted small">Dolu daire = kullanılabilir slot. Büyü yapınca otomatik düşer; ${cast.type === 'pact' ? 'kısa' : 'uzun'} dinlenmede dolar.</p></div>`);
    }
    const byLv = {};
    ids.forEach(id => { const s = D.SPELLS[id]; (byLv[s.lv] = byLv[s.lv] || []).push(id); });
    Object.keys(byLv).sort().forEach(lv => {
      lines.push(`<h4 class="sublvl">${+lv === 0 ? 'Cantrip (sınırsız)' : lv + '. seviye'}</h4><div class="spells">`);
      byLv[lv].forEach(id => {
        const s = D.SPELLS[id];
        const summ = spellSumm(s, c, o);
        const tag = o.cast && o.cast.always.includes(id) ? '<i class="tagi">hep hazır</i>' : (o.miSpell === id || o.bonusCantrips.includes(id) ? '<i class="tagi">' + (o.miSpell === id ? 'Büyüye Giriş' : 'tür/yetenek') + '</i>' : '');
        lines.push(`<details class="spell"><summary><span class="sp-n">${esc(s.n)} ${tag}</span><small>${esc(CT[s.ct] || s.ct)} · ${esc(s.r)}${s.c ? ' · konsantrasyon' : ''}${s.rit ? ' · ritüel' : ''}</small><span class="sp-s">${esc(summ)}</span>
          ${ed ? `<button class="btn small cast" data-sh="cast" data-id="${id}">${s.lv ? 'Yap' : 'At'}</button>` : ''}</summary><p>${esc(s.d)} <span class="muted">(${esc(s.en)})</span></p></details>`);
      });
      lines.push(`</div>`);
    });
    if (ed && cast) lines.push(`<button class="btn ghost" data-sh="editspells">Büyüleri değiştir</button>`);
    return lines.join('');
  }
  function allSpells(c, o) {
    const ids = [];
    if (o.cast) ids.push(...(c.cantrips || []), ...(c.spells || []), ...o.cast.always);
    ids.push(...o.bonusCantrips);
    if (o.miSpell) ids.push(o.miSpell);
    return [...new Set(ids)].filter(id => D.SPELLS[id] && (D.SPELLS[id].lv === 0 || !o.cast || D.SPELLS[id].lv <= Math.max(1, o.cast.maxLv) || id === o.miSpell));
  }
  function spellSumm(s, c, o) {
    const cs = R.spellCaster(c, o, s.id);
    if (s.atk) return (s.cnt > 1 ? s.cnt + '× ' : '') + sg(cs.atk) + ' isabet, ' + s.dmg + (s.dm ? sg(o.mod[cs.ab]) : '') + (s.id === 'eldritch-blast' && (c.choices.inv || []).includes('agonizing') ? sg(o.mod.cha) : '') + ' ' + D.DT[s.dt];
    if (s.save && s.dmg) return 'DC ' + cs.dc + ' ' + D.ABS[s.save] + ', ' + s.dmg + ' ' + D.DT[s.dt];
    if (s.save) return 'DC ' + cs.dc + ' ' + D.ABS[s.save] + ' kurtarması';
    if (s.auto && s.dmg) return (s.cnt ? s.cnt + '× ' : '') + s.dmg + ' ' + D.DT[s.dt] + ' (ıskalamaz)';
    if (s.heal) return s.heal + (s.hm ? sg(o.mod[cs.ab]) : '') + ' iyileşme';
    if (s.th) return s.th + ' geçici HP';
    if (s.dmg) return '+' + s.dmg + ' ' + D.DT[s.dt];
    if (s.roll) return '+' + s.roll;
    return '';
  }

  // ---------- Atışlar ----------
  function ctxOf(c, o) { return { mod: o.mod, lvl: o.lvl, sneak: o.sneak }; }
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
    if (t.raging && a.ab === 'str' && !a.ranged) flat += 2;
    if (two && a.vers && c.choices.fs === 'dueling') flat -= 2;
    expr = (expr ? expr : '') + (flat ? (flat > 0 ? '+' : '') + flat : (expr ? '' : '0'));
    const lines = [L];
    const dmg = App.dmgLine('Hasar', expr, ctxOf(c, o), a.dt, crit, a.gwf);
    lines.push(dmg);
    const extra = [];
    const nc = Object.assign({}, c.toggles || {});
    let changedT = false;
    const fin = a.ranged || /f/.test((D.WEAPONS[a.k] || [])[6] || '');
    if (t.sneak && o.sneak && fin) { extra.push(['Sinsi Saldırı', o.sneak, a.dt]); nc.sneak = false; changedT = true; }
    if (t.hm) extra.push(['Avcının İşareti', '1d6', 'force']);
    if (t.df) extra.push(['Tanrısal Lütuf', '1d4', 'radiant']);
    if (t.colossus) extra.push(['Dev Avcısı', '1d8', a.dt]);
    if (L.fumble || L.total < 0) { /* ıska; yine de hasarı göster */ }
    extra.forEach(([n, e, dt]) => lines.push(App.dmgLine(n, e, ctxOf(c, o), dt, crit)));
    if (extra.length) { const tot = lines.slice(1).reduce((s, l) => s + l.total, 0); lines.push({ k: 'Toplam hasar', total: tot, detail: 'isabet ederse' }); }
    App.roll({ who: c.name, label: a.n + (two ? ' (iki el)' : ''), lines, fx: FX.kindFor(a.dt), note: a.mastery ? 'Ustalık: ' + D.MASTERY[a.mastery][0] + ' — ' + D.MASTERY[a.mastery][1] : '' });
    if (changedT) { const cc = deep(c); cc.toggles = nc; App.setChar(cc); }
  }
  async function doCast(c, o, id) {
    const s = D.SPELLS[id]; if (!s) return;
    const cs = R.spellCaster(c, o, id);
    let slotLv = 0, useFree = null;
    if (s.lv > 0) {
      const freeK = FREE[id] || (o.miSpell === id ? 'mi' : null);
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
    let dmgExpr = s.dmg ? upExpr(s.dmg, s.up) : null;
    if (dmgExpr && s.dm) dmgExpr += sg(o.mod[cs.ab]).replace('−', '-');
    if (id === 'eldritch-blast' && (c.choices.inv || []).includes('agonizing')) dmgExpr += '+' + o.mod.cha;
    const n = (s.cnt || 1) + (s.upn ? up * s.upn : 0);
    if (s.atk) {
      for (let i = 0; i < n; i++) {
        const L = App.d20Line(n > 1 ? (i + 1) + '. ışın' : 'Büyü saldırısı', cs.atk);
        lines.push(L);
        lines.push(App.dmgLine('Hasar', dmgExpr, ctx, s.dt, L.crit && !L.fumble));
        if (n > 1) S.ui.adv = S.ui.adv; // aynı avantaj tüm ışınlara uygulanmaz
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
    if (a === 'new') return Sh.openWizard(null);
    if (a === 'pick') { S.ui.charId = b.dataset.id; Sh.render(); return; }
    const c = S.chars[S.ui.charId]; if (!c) return;
    const o = R.compute(c);
    const ed = App.canEditChar(c);
    if (!ed && !['check', 'save', 'skill'].includes(a)) return;
    const cc = deep(c);
    switch (a) {
      case 'edit': Sh.openWizard(c); break;
      case 'editspells': Sh.openWizard(c, 'spells'); break;
      case 'place': {
        // Zaten haritadaysa ikinci token açma (ekran eski kalmış olabilir).
        if (Object.values(S.toks).some(t => t.charId === c.id)) { App.showTab('board'); App.toast('Tokenın zaten haritada.'); Sh.render(); break; }
        const c0 = App.Board.viewCenterCell(), at = App.Board.freeCell(c0.x, c0.y, 1, true);
        App.setTok({ id: uid('t'), kind: 'pc', charId: c.id, x: at.x, y: at.y, size: 1 });
        App.showTab('board'); App.toast('Tokenın haritada. Sürükleyerek taşı.'); break;
      }
      case 'locate': App.showTab('board'); break;
      case 'init': App.rollInitFor(c); break;
      case 'delete': if (await App.confirm('Karakteri sil?', (c.name || 'Bu karakter') + ' ve haritadaki tokenı silinecek.', 'Sil')) { App.delChar(c.id); S.ui.charId = null; } break;
      case 'owner': {
        const opts = Object.entries(S.pres).filter(([, p]) => p.name && p.role !== 'gm');
        const v = await App.dialog(`<form method="dialog" class="dlg"><h3>Bu karakter kimin?</h3><p>Seçtiğin oyuncu bu karakteri kendi telefonundan yönetebilir.</p><div class="btnrow col">${opts.map(([pid, p]) => `<button class="btn" value="${pid}">${esc(p.name)}${App.isOn(p) ? '' : ' (çevrimdışı)'}</button>`).join('')}<button class="btn" value="__npc">Kimse (NPC / GM yönetir)</button></div><div class="btnrow end"><button class="btn ghost" value="">Vazgeç</button></div></form>`);
        if (!v || !S.chars[c.id]) break;
        const x = deep(S.chars[c.id]); if (v === '__npc') { x.owner = null; x.ownerName = ''; x.npc = true; } else { x.owner = v; x.ownerName = (S.pres[v] || {}).name || ''; x.npc = false; } App.setChar(x); break;
      }
      case 'dmg': case 'heal': case 'temp': {
        const amt = Math.abs(parseInt(($('[data-sh-in="amt"]') || {}).value, 10) || 0);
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
        App.roll({ who: c.name, label: 'Nefes Silahı', lines: [{ k: 'Çeviklik kurtarması', total: o.breath.dc, detail: 'DC' }, App.dmgLine('Hasar', '1d10', {}, o.breath.dt)], fx: FX.kindFor(o.breath.dt), note: 'Kurtaran yarı hasar alır.' });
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
      case 'wdel': cc.weapons.splice(+b.dataset.i, 1); App.setChar(cc); break;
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
        const x = deep(S.chars[c.id]);
        x.hp.cur = null; x.hp.temp = 0; x.slots = {}; x.res = {}; x.hdUsed = 0; x.death = { s: 0, f: 0 };
        x.cond = x.cond.filter(k => k !== 'unconscious' && k !== 'concentrating');
        x.toggles = {}; if (x.species === 'human') x.insp = true;
        App.setChar(x); App.toast('Uzun dinlenme bitti: her şey doldu.'); break;
      }
    }
  });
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
    else if (k === 'shield' || k === 'mageArmor') cc[k] = b.checked;
    else if (k === 'acBonus' || k === 'gold') cc[k] = Math.max(-99, Math.min(999999, parseInt(b.value, 10) || 0));
    else if (k === 'armor') cc.armor = b.value;
    else if (k === 'wadd') { if (!b.value) return; cc.weapons = (cc.weapons || []).concat(b.value); }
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

  // ================= SİHİRBAZ =================
  let W = null, W0 = '', step = 0, isNew = false, eqEdited = false;
  const STEPS = [['basics', 'Sınıf'], ['species', 'Tür'], ['bg', 'Geçmiş'], ['abil', 'Yetenekler'], ['skills', 'Beceriler'], ['spells', 'Büyüler'], ['gear', 'Ekipman'], ['look', 'Görünüş']];
  const ARRAY = [15, 14, 13, 12, 10, 8];

  Sh.openWizard = function (c, startAt) {
    isNew = !c;
    W = c ? deep(c) : R.blankChar();
    App.fixChar(W);
    if (isNew) {
      if (!App.isGM()) { W.owner = S.me.pid; W.ownerName = S.me.name; } else { W.owner = null; W.npc = true; }
      applyClassDefaults(); W.name = '';
      W.avatar.skin = R.rnd(6) - 1; W.avatar.hair = R.rnd(7) - 1; W.avatar.hairColor = R.rnd(8) - 1; W.avatar.bg = R.rnd(6) - 1;
    }
    W._method = W._method || 'rec';
    eqEdited = !isNew;
    step = startAt ? STEPS.findIndex(s => s[0] === startAt) : 0;
    $('#wizard').hidden = false; document.body.classList.add('wiz-open');
    drawnStep = -1; drawWizard(); W0 = JSON.stringify(W);
  };
  function closeWizard() { $('#wizard').hidden = true; document.body.classList.remove('wiz-open'); W = null; }
  function applyClassDefaults() {
    const cl = D.CLASSES[W.cls];
    W.base = Object.assign({}, cl.rec); W._method = 'rec';
    W.skills = []; W.expertise = []; W.choices = {}; W.cantrips = []; W.spells = [];
    applyGear();
  }
  function applyGear() {
    const cl = D.CLASSES[W.cls], bg = D.BGS[W.bg];
    W.armor = cl.equip.armor; W.shield = cl.equip.shield;
    W.weapons = [...new Set(cl.equip.weapons.concat(bg.weapons || []))];
    W.items = cl.equip.items.concat(bg.items).join('\n'); W.gold = cl.equip.gold + bg.gold;
  }
  function stepsFor() {
    const o = R.compute(W);
    return STEPS.filter(s => s[0] !== 'spells' || o.cast || o.featKeys.includes('magic'));
  }
  function drawWizard() {
    const steps = stepsFor();
    if (step >= steps.length) step = steps.length - 1;
    const cur = steps[step][0];
    const o = R.compute(W);
    const el = $('#wizard');
    // İskelet bir kez kurulur; sonra yalnızca değişen parça yenilenir. Böylece bir seçeneğe
    // basınca sayfa en üste zıplamaz, üst şerit ve resim titremez.
    if (!$('.wiz', el)) {
      el.innerHTML = `<div class="wiz"><header class="wiz-top"><button class="btn ghost" data-wz="close">Kapat</button><ol class="wiz-steps"></ol><div class="wiz-sum"></div></header>
        <div class="wiz-body"></div><footer class="wiz-foot"></footer></div>`;
      drawnStep = -1;
    }
    const body = $('.wiz-body', el), ol = $('.wiz-steps', el), y = body.scrollTop, moved = drawnStep !== step;
    setHTML(ol, steps.map((s, i) => `<li class="${i === step ? 'on' : i < step ? 'done' : ''}"><button data-wz="go" data-i="${i}" aria-label="${i + 1}. adım: ${s[1]}" ${i === step ? 'aria-current="step"' : ''}><span>${i + 1}</span><em>${s[1]}</em></button></li>`).join(''));
    setHTML($('.wiz-sum', el), `<img src="${App.avatarURL(W)}" alt=""><div><b>${esc(W.name || 'Yeni karakter')}</b><small>Sv ${o.lvl} ${esc(o.sp.n)} ${esc(o.cl.n)} · HP ${o.maxHp} · AC ${o.ac}</small></div>`);
    setHTML(body, STEP_HTML[cur](o));
    setHTML($('.wiz-foot', el), `${step > 0 ? '<button class="btn" data-wz="prev">Geri</button>' : '<span></span>'}
        ${step < steps.length - 1 ? '<button class="btn primary" data-wz="next">İleri</button>' : `<button class="btn primary" data-wz="save">${isNew ? 'Karakteri kaydet' : 'Değişiklikleri kaydet'}</button>`}`);
    body.scrollTop = moved ? 0 : y;
    const on = $('li.on', ol);
    if (moved && on) ol.scrollLeft += on.getBoundingClientRect().left - ol.getBoundingClientRect().left - (ol.clientWidth - on.offsetWidth) / 2;
    drawnStep = step;
  }
  let drawnStep = -1;
  const lastHTML = new WeakMap();
  function setHTML(node, html) { if (lastHTML.get(node) !== html) { node.innerHTML = html; lastHTML.set(node, html); } }
  function card(group, val, on, title, desc, extra) {
    return `<button class="opt ${on ? 'on' : ''}" data-wz="set" data-g="${group}" data-v="${esc(val)}" aria-pressed="${on}"><b>${title}</b>${extra ? `<span class="opt-x">${extra}</span>` : ''}<p>${esc(desc)}</p></button>`;
  }
  function checkList(group, list, chosen, max, labelFn, descFn, lock) {
    const full = chosen.length >= max;
    return `<div class="checks">${list.map(k => {
      const on = chosen.includes(k); const locked = lock && lock.includes(k);
      return `<label class="ck ${on || locked ? 'on' : ''} ${(!on && full) || locked ? 'dis' : ''}"><input type="checkbox" data-wz="tog" data-g="${group}" data-v="${k}" ${on || locked ? 'checked' : ''} ${(!on && full) || locked ? 'disabled' : ''}><span><b>${esc(labelFn(k))}</b>${descFn ? `<small>${esc(descFn(k))}</small>` : ''}</span></label>`;
    }).join('')}</div>`;
  }
  const STEP_HTML = {
    basics(o) {
      return `<h2>Adın ve sınıfın</h2>
        <label class="field">Karakterin adı<input data-wz-in="name" value="${esc(W.name)}" maxlength="30" placeholder="ör. Thorin, Lyra, Kara Mehmet"></label>
        <div class="field"><span>Seviye</span><div class="seg big">${[1, 2, 3].map(l => `<button data-wz="set" data-g="level" data-v="${l}" class="${o.lvl === l ? 'on' : ''}">${l}</button>`).join('')}</div><small class="muted">Tek seferlik oyunlar için genelde 1–3. Seviye arttıkça can ve özellikler artar.</small></div>
        <h3>Sınıf: ne tür bir kahramansın?</h3>
        <div class="opts">${Object.entries(D.CLASSES).map(([k, c]) => card('cls', k, W.cls === k, `${c.icon} ${c.n} <small>${c.en}</small>`, c.d, `Can zarı d${c.hd}`)).join('')}</div>
        <p class="muted small">İlk kez oynuyorsan: Savaşçı, Barbar veya Rahip kolaydır.</p>`;
    },
    species(o) {
      const sp = D.SPECIES[W.species];
      let sub = '';
      if (sp.lineages) sub = `<h3>${esc(sp.n)} soyu</h3><div class="opts small">${Object.entries(sp.lineages).map(([k, l]) => card('lineage', k, W.lineage === k, l[0], l[1])).join('')}</div>`;
      if (sp.ancestry) sub = `<h3>Ejder soyu (nefesinin elementi)</h3><div class="opts small">${Object.entries(D.DRAGON).map(([k, d]) => card('ancestry', k, W.ancestry === k, d[0], D.DT[d[1]] + ' nefesi ve direnci')).join('')}</div>`;
      if (sp.giant) sub = `<h3>Dev soyu</h3><div class="opts small">${Object.entries(D.GIANT).map(([k, g]) => card('giant', k, W.giant === k, g[0], g[1])).join('')}</div>`;
      if (W.species === 'elf') sub += `<h3>Keskin Duyular</h3><div class="opts small">${D.SPECIES.elf.keen.map(k => card('keen', k, W.keen === k, D.SKILLS[k][0], D.SKILLS[k][2])).join('')}</div>`;
      return `<h2>Tür: hangi halktansın?</h2>
        <div class="opts">${Object.entries(D.SPECIES).map(([k, s]) => card('species', k, W.species === k, `${s.n} <small>${s.en}</small>`, s.d, `${s.size} · ${String(s.speed).replace('.', ',')} m hız${s.dv ? ' · karanlıkta ' + s.dv + ' m' : ''}`)).join('')}</div>
        ${sub}
        <h3>${esc(sp.n)} özellikleri</h3><ul class="traits">${sp.t.map(t => `<li><b>${esc(t[0])}:</b> ${esc(t[1])}</li>`).join('')}</ul>`;
    },
    bg(o) {
      const bg = D.BGS[W.bg];
      const plus = W.bgPlus || {};
      const mode = Object.values(plus).some(v => v === 2) ? '21' : '111';
      let mi = '';
      if (bg.feat === 'magic') {
        const list = bg.list;
        const cans = Object.values(D.SPELLS).filter(s => s.lv === 0 && s.cls.includes(list)).map(s => s.id);
        const ones = Object.values(D.SPELLS).filter(s => s.lv === 1 && s.cls.includes(list)).map(s => s.id);
        mi = `<h3>Büyüye Giriş: ${list === 'cleric' ? 'Rahip' : 'Sihirbaz'} listesinden seç</h3>
          <p class="muted">2 cantrip:</p>${checkList('mi-c', cans, W.mi.cantrips || [], 2, k => D.SPELLS[k].n, k => D.SPELLS[k].d)}
          <p class="muted">1 tane 1. seviye büyü (günde 1 kez slotsuz):</p><div class="opts small">${ones.map(k => card('mi-s', k, W.mi.spell === k, D.SPELLS[k].n, D.SPELLS[k].d)).join('')}</div>`;
      }
      return `<h2>Geçmiş: kahraman olmadan önce neydin?</h2>
        <div class="opts">${Object.entries(D.BGS).map(([k, b]) => card('bg', k, W.bg === k, `${b.n} <small>${b.en}</small>`, b.d, `${b.sk.map(s => D.SKILLS[s][0]).join(', ')} · ${D.FEATS[b.feat][0]}`)).join('')}</div>
        <h3>Yetenek artışı</h3>
        <p class="muted">Geçmişin şu üç yeteneği artırır: ${bg.ab.map(a => D.ABN[a]).join(', ')}. Birine +2 ve birine +1 ver, ya da üçüne de +1.</p>
        <div class="seg"><button data-wz="plusmode" data-v="21" class="${mode === '21' ? 'on' : ''}">+2 ve +1</button><button data-wz="plusmode" data-v="111" class="${mode === '111' ? 'on' : ''}">Üçüne +1</button></div>
        ${mode === '21' ? `<div class="plusgrid">${bg.ab.map(a => `<div><b>${D.ABN[a]}</b><div class="seg">${[0, 1, 2].map(v => `<button data-wz="plus" data-a="${a}" data-v="${v}" class="${(plus[a] || 0) === v ? 'on' : ''}">+${v}</button>`).join('')}</div></div>`).join('')}</div>` : ''}
        <h3>Başlangıç yeteneği (feat): ${esc(D.FEATS[bg.feat][0])}</h3><p>${esc(D.FEATS[bg.feat][1])}</p>
        ${mi}
        ${W.species === 'human' ? `<h3>İnsan: ekstra başlangıç yeteneği</h3><div class="opts small">${D.HUMAN_FEATS.map(k => card('humanFeat', k, W.humanFeat === k, D.FEATS[k][0], D.FEATS[k][1])).join('')}</div>` : ''}`;
    },
    abil(o) {
      const m = W._method;
      const used = D.ABIL.map(([a]) => W.base[a]);
      return `<h2>Yetenek puanları</h2>
        <p class="muted">Her yetenek bir sayı: 10 ortalama, 15 çok iyi. Sayının yanındaki "değer" (ör. +2) zarlara eklenir.</p>
        <div class="seg"><button data-wz="method" data-v="rec" class="${m === 'rec' ? 'on' : ''}">Önerilen</button><button data-wz="method" data-v="arr" class="${m === 'arr' ? 'on' : ''}">Kendim dağıtayım</button><button data-wz="method" data-v="man" class="${m === 'man' ? 'on' : ''}">Zarla attım / elle</button></div>
        <p class="muted small">${m === 'rec' ? 'Sınıfına göre en iyi dağılım hazır. Değiştirmek istersen "Kendim dağıtayım".' : m === 'arr' ? '15, 14, 13, 12, 10, 8 sayılarını yeteneklere dağıt. Her sayı bir kez.' : 'Gerçek zarla attıysan sonuçları gir (3–18).'}</p>
        <div class="abgrid">${D.ABIL.map(([a, n, s, d]) => {
          let inp;
          if (m === 'arr') inp = `<select data-wz-in="base-${a}">${ARRAY.map(v => `<option value="${v}" ${W.base[a] === v ? 'selected' : ''}>${v}${used.filter(x => x === v).length > 1 && W.base[a] === v ? ' (tekrar!)' : ''}</option>`).join('')}</select>`;
          else if (m === 'man') inp = `<input type="number" min="3" max="18" value="${W.base[a]}" data-wz-in="base-${a}">`;
          else inp = `<b class="big">${W.base[a]}</b>`;
          return `<div class="abw"><b>${n}</b><small>${esc(d)}</small>${inp}<span class="abfin">${(W.bgPlus || {})[a] ? '+' + W.bgPlus[a] + ' geçmiş = ' : ''}<b>${o.score[a]}</b> → değer <b>${sg(o.mod[a])}</b></span></div>`;
        }).join('')}</div>
        ${m === 'arr' && new Set(used).size < 6 ? '<p class="err">Aynı sayıyı iki kez kullandın; her sayı bir kez kullanılmalı.</p>' : ''}`;
    },
    skills(o) {
      const cl = o.cl;
      const lockBg = o.bg.sk.concat(W.species === 'elf' && W.keen ? [W.keen] : []);
      const from = o.skillFrom.filter(k => !lockBg.includes(k));
      W.skills = W.skills.filter(k => !lockBg.includes(k)).slice(0, o.nSkills);
      let html = `<h2>Beceriler ve seçimler</h2>
        <p class="muted">Yetkin olduğun becerilerde zarına +2 eklenir. Geçmişinden gelenler zaten işaretli.</p>
        <h3>${o.nSkills} beceri seç <small>(${W.skills.length}/${o.nSkills})</small></h3>
        ${checkList('skills', Object.keys(D.SKILLS).filter(k => from.includes(k) || lockBg.includes(k)), W.skills, o.nSkills, k => D.SKILLS[k][0] + ' (' + D.ABS[D.SKILLS[k][1]] + ')', k => D.SKILLS[k][2], lockBg)}`;
      if (o.nExpertise) {
        const pool = [...o.prof];
        W.expertise = W.expertise.filter(k => pool.includes(k)).slice(0, o.nExpertise);
        html += `<h3>Uzmanlık: ${o.nExpertise} beceri seç <small>(yeterlik iki kat: +4)</small></h3>${checkList('expertise', pool, W.expertise, o.nExpertise, k => D.SKILLS[k][0], null)}`;
      }
      (cl.choices || []).forEach(q => {
        if (q.lv > o.lvl) return;
        const multi = typeof q.multi === 'function' ? q.multi(o.lvl) : q.multi;
        if (multi) {
          const ch = (W.choices[q.k] || []).filter(k => q.o.some(x => x[0] === k && (!x[3] || x[3] <= o.lvl))).slice(0, multi);
          W.choices[q.k] = ch;
          html += `<h3>${esc(q.n)} <small>(${ch.length}/${multi})</small></h3>${checkList('ch-' + q.k, q.o.filter(x => !x[3] || x[3] <= o.lvl).map(x => x[0]), ch, multi, k => q.o.find(x => x[0] === k)[1], k => q.o.find(x => x[0] === k)[2])}`;
        } else {
          html += `<h3>${esc(q.n)}</h3><div class="opts small">${q.o.map(x => card('ch-' + q.k, x[0], W.choices[q.k] === x[0], x[1], x[2])).join('')}</div>`;
        }
      });
      return html;
    },
    spells(o) {
      let html = '<h2>Büyüler</h2>';
      if (o.cast) {
        const cl = W.cls;
        const cans = Object.values(D.SPELLS).filter(s => s.lv === 0 && s.cls.includes(cl)).map(s => s.id).filter(k => !o.bonusCantrips.includes(k));
        const lvs = Object.values(D.SPELLS).filter(s => s.lv >= 1 && s.lv <= o.cast.maxLv && s.cls.includes(cl) && !o.cast.always.includes(s.id) && s.id !== o.miSpell).map(s => s.id);
        W.cantrips = W.cantrips.filter(k => cans.includes(k)).slice(0, o.cast.nCantrips);
        W.spells = W.spells.filter(k => lvs.includes(k)).slice(0, o.cast.nPrep);
        html += `<p class="muted">Cantrip'ler sınırsız kullanılır. Seviyeli büyüler slot harcar (slotlar dinlenince dolar).</p>`;
        if (o.cast.nCantrips) html += `<h3>${o.cast.nCantrips} cantrip seç <small>(${W.cantrips.length}/${o.cast.nCantrips})</small></h3>${checkList('cantrips', cans, W.cantrips, o.cast.nCantrips, k => D.SPELLS[k].n + spellHint(k), k => D.SPELLS[k].d)}`;
        html += `<h3>${o.cast.nPrep} hazır büyü seç <small>(${W.spells.length}/${o.cast.nPrep})</small></h3>${checkList('spells', lvs, W.spells, o.cast.nPrep, k => D.SPELLS[k].n + ' (' + D.SPELLS[k].lv + ')' + spellHint(k), k => D.SPELLS[k].d)}`;
        if (o.cast.always.length) html += `<p class="muted small">Her zaman hazır (sayılmaz): ${o.cast.always.map(k => D.SPELLS[k].n).join(', ')}</p>`;
      }
      if (o.featKeys.includes('magic')) html += `<p class="muted small">Büyüye Giriş seçimlerin "Geçmiş" adımında.</p>`;
      return html;
    },
    gear(o) {
      return `<h2>Ekipman</h2>
        <p class="muted">Sınıfının ve geçmişinin başlangıç ekipmanı hazır. İstersen değiştir; sonra kağıttan da düzenleyebilirsin.</p>
        <button class="btn ghost" data-wz="gearreset">Başlangıç ekipmanına dön</button>
        <label class="field">Zırh<select data-wz-in="armor">${Object.entries(D.ARMOR).map(([k, a]) => `<option value="${k}" ${W.armor === k ? 'selected' : ''}>${esc(a[0])}${k !== 'none' ? ' (AC ' + a[3] + (a[4] === null ? ' + ÇEV' : a[4] ? ' + ÇEV en çok 2' : '') + ')' : ''}</option>`).join('')}</select></label>
        <p class="muted small">Sınıfının kullanabildiği: ${esc(o.cl.prof)}</p>
        <label class="check"><input type="checkbox" data-wz-in="shield" ${W.shield ? 'checked' : ''}> Kalkan (+2 AC)</label>
        <h3>Silahlar</h3>
        ${checkList('weapons', Object.keys(D.WEAPONS), W.weapons, 6, k => D.WEAPONS[k][0] + ' · ' + D.WEAPONS[k][4] + ' ' + D.DT[D.WEAPONS[k][5]] + (R.weaponProf(W, k) ? '' : ' (yetkin değil)'), null)}
        <label class="field">Eşyalar<textarea rows="4" data-wz-in="items">${esc(W.items)}</textarea></label>
        <label class="field">Altın (GP)<input type="number" min="0" data-wz-in="gold" value="${+W.gold || 0}"></label>`;
    },
    look(o) {
      const av = W.avatar || {};
      const skins = Avatar.skinList(W.species);
      const opt = (k, list) => list.map((n, i) => `<button class="chip ${(av[k] || 0) === i ? 'on' : ''}" data-wz="av" data-k="${k}" data-v="${i}">${esc(n)}</button>`).join('');
      const sw = (k, cols) => cols.map((c, i) => `<button class="sw ${(av[k] || 0) % cols.length === i ? 'on' : ''}" style="background:${c}" data-wz="av" data-k="${k}" data-v="${i}" aria-label="Renk ${i + 1}"></button>`).join('');
      return `<h2>Görünüş</h2>
        <div class="look">
          <div class="look-prev"><img src="${App.avatarURL(W)}" alt="Avatar önizleme"><label class="btn file">Fotoğraf yükle<input type="file" accept="image/*" data-wz-in="photo" hidden></label>
            ${av.kind === 'img' ? '<button class="btn ghost" data-wz="avgen">Çizime dön</button>' : '<button class="btn ghost" data-wz="avrand">Rastgele</button>'}</div>
          <div class="look-opts ${av.kind === 'img' ? 'dim' : ''}">
            <b>Ten${W.species === 'dragonborn' ? ' / pul' : ''}</b><div class="swatches">${sw('skin', skins)}</div>
            ${W.species !== 'dragonborn' ? `<b>Saç</b><div class="chips">${opt('hair', Avatar.HAIR)}</div>
            <b>Saç rengi</b><div class="swatches">${sw('hairColor', Avatar.HAIRC)}</div>
            <b>Gözler</b><div class="chips">${opt('eyes', Avatar.EYES)}</div>
            <b>Ağız</b><div class="chips">${opt('mouth', Avatar.MOUTH)}</div>
            <b>Sakal</b><div class="chips">${opt('beard', Avatar.BEARD)}</div>` : ''}
            <b>Arka plan</b><div class="swatches">${sw('bg', Avatar.BG)}</div>
          </div>
        </div>
        ${App.isGM() && isNew ? `<h3>Bu karakter kimin?</h3><div class="opts small">${card('owner', '', !W.owner, 'NPC / ben yöneteceğim', 'Oyunculardan biri değil.')}${Object.entries(S.pres).filter(([, p]) => p.name && p.role !== 'gm').map(([pid, p]) => card('owner', pid, W.owner === pid, esc(p.name), 'Bu oyuncu kendi telefonundan yönetir.')).join('')}</div>` : ''}
        <h3>Özet</h3>${summaryHTML(o)}`;
    }
  };
  function spellHint(k) { const s = D.SPELLS[k]; return s.dmg ? ' · ' + s.dmg + ' ' + D.DT[s.dt] : s.heal ? ' · iyileştirir' : ''; }
  function summaryHTML(o) {
    const miss = missing(o);
    return `<div class="summary"><p><b>${esc(W.name || 'İsimsiz')}</b>, seviye ${o.lvl} ${esc(o.sp.n)} ${esc(o.cl.n)} (${esc(o.bg.n)}).</p>
      <p>HP <b>${o.maxHp}</b> · AC <b>${o.ac}</b> · İnisiyatif <b>${sg(o.init)}</b> · Hız <b>${String(o.speed).replace('.', ',')} m</b></p>
      <p>${D.ABIL.map(([a, n, s]) => `${s} <b>${o.score[a]}</b> (${sg(o.mod[a])})`).join(' · ')}</p>
      ${miss.length ? `<p class="warn">Eksik kalanlar (sonra da tamamlayabilirsin): ${miss.map(esc).join(', ')}</p>` : '<p class="ok">Her şey tamam.</p>'}</div>`;
  }
  function missing(o) {
    const m = [];
    if (!W.name.trim()) m.push('ad');
    if (W.skills.length < o.nSkills) m.push((o.nSkills - W.skills.length) + ' beceri');
    if (o.cast && W.cantrips.length < o.cast.nCantrips) m.push((o.cast.nCantrips - W.cantrips.length) + ' cantrip');
    if (o.cast && W.spells.length < o.cast.nPrep) m.push((o.cast.nPrep - W.spells.length) + ' büyü');
    (o.cl.choices || []).forEach(q => { if (q.lv <= o.lvl && (!W.choices[q.k] || (Array.isArray(W.choices[q.k]) && !W.choices[q.k].length))) m.push(q.n.replace(/ \(.*\)/, '').toLowerCase()); });
    if (o.sp.lineages && !W.lineage) m.push('soy');
    return m;
  }

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-wz]'); if (!b || !W) return;
    const a = b.dataset.wz;
    if (b.tagName === 'INPUT') return;
    const steps = stepsFor();
    switch (a) {
      case 'close':
        if ((!isNew && JSON.stringify(W) === W0) || await App.confirm('Kapat?', isNew ? 'Karakter kaydedilmeden kapanacak.' : 'Kaydedilmemiş değişiklikler kaybolur.', 'Kapat')) closeWizard();
        return;
      case 'go': step = +b.dataset.i; break;
      case 'prev': step = Math.max(0, step - 1); break;
      case 'next':
        if (steps[step][0] === 'basics' && !W.name.trim()) { App.toast('Karakterine bir ad ver.', 'err'); const i = $('[data-wz-in="name"]'); i && i.focus(); return; }
        step = Math.min(steps.length - 1, step + 1); break;
      case 'save': return saveWizard();
      case 'set': {
        const g = b.dataset.g, v = b.dataset.v;
        if (g === 'level') W.level = Math.max(1, Math.min(3, +v));
        else if (g === 'cls') { if (W.cls !== v) { W.cls = v; applyClassDefaults(); } }
        else if (g === 'species') { if (W.species !== v) { W.species = v; const sp = D.SPECIES[v]; W.lineage = sp.lineages ? Object.keys(sp.lineages)[0] : ''; W.avatar.skin = 0; W.avatar.beard = v === 'dwarf' ? 3 : W.avatar.beard; } }
        else if (g === 'bg') { if (W.bg !== v) { W.bg = v; const ab = D.BGS[v].ab; W.bgPlus = {}; const order = ab.slice().sort((x, y) => (W.base[y] || 0) - (W.base[x] || 0)); W.bgPlus[order[0]] = 2; W.bgPlus[order[1]] = 1; W.mi = { cantrips: [], spell: '' }; if (!eqEdited) applyGear(); } }
        else if (g === 'mi-s') W.mi.spell = v;
        else if (g === 'owner') { W.owner = v || null; W.npc = !v; W.ownerName = v ? S.pres[v].name : ''; }
        else if (g.startsWith('ch-')) W.choices[g.slice(3)] = v;
        else W[g] = v;
        break;
      }
      case 'plusmode': {
        const ab = D.BGS[W.bg].ab;
        if (b.dataset.v === '111') { W.bgPlus = {}; ab.forEach(x => W.bgPlus[x] = 1); }
        else { W.bgPlus = {}; W.bgPlus[ab[0]] = 2; W.bgPlus[ab[1]] = 1; }
        break;
      }
      case 'plus': {
        const ab = D.BGS[W.bg].ab, x = b.dataset.a, v = +b.dataset.v;
        const P = Object.assign({}, W.bgPlus); P[x] = v;
        if (v === 2) ab.forEach(y => { if (y !== x && P[y] === 2) P[y] = 1; });
        if (v === 1) ab.forEach(y => { if (y !== x && P[y] === 1) P[y] = 0; });
        if (v === 2 && !ab.some(y => y !== x && P[y] === 1)) { const y = ab.find(z => z !== x); P[y] = 1; }
        W.bgPlus = P; break;
      }
      case 'method': {
        W._method = b.dataset.v;
        if (W._method === 'rec') W.base = Object.assign({}, D.CLASSES[W.cls].rec);
        if (W._method === 'arr') { const vals = D.ABIL.map(([x]) => W.base[x]).sort((p, q) => q - p); if (vals.join() !== ARRAY.join()) W.base = Object.assign({}, D.CLASSES[W.cls].rec); }
        break;
      }
      case 'gearreset': applyGear(); eqEdited = false; break;
      case 'av': W.avatar = Object.assign({}, W.avatar, { kind: 'gen', [b.dataset.k]: +b.dataset.v }); break;
      case 'avgen': W.avatar = Object.assign({}, W.avatar, { kind: 'gen' }); break;
      case 'avrand': W.avatar = Object.assign({}, W.avatar, { kind: 'gen', skin: R.rnd(Avatar.skinList(W.species).length) - 1, hair: R.rnd(7) - 1, hairColor: R.rnd(8) - 1, eyes: R.rnd(3) - 1, mouth: R.rnd(4) - 1, beard: R.rnd(4) - 1, bg: R.rnd(6) - 1 }); break;
      default: return;
    }
    drawWizard();
  });
  document.addEventListener('change', async e => {
    const b = e.target.closest('[data-wz],[data-wz-in]'); if (!b || !W) return;
    if (b.dataset.wz === 'tog') {
      const g = b.dataset.g, v = b.dataset.v;
      const tog = arr => b.checked ? [...new Set(arr.concat(v))] : arr.filter(x => x !== v);
      if (g === 'skills') W.skills = tog(W.skills);
      else if (g === 'expertise') W.expertise = tog(W.expertise);
      else if (g === 'cantrips') W.cantrips = tog(W.cantrips);
      else if (g === 'spells') W.spells = tog(W.spells);
      else if (g === 'weapons') { W.weapons = tog(W.weapons); eqEdited = true; }
      else if (g === 'mi-c') W.mi.cantrips = tog(W.mi.cantrips || []);
      else if (g.startsWith('ch-')) W.choices[g.slice(3)] = tog(W.choices[g.slice(3)] || []);
      const y = $('.wiz-body').scrollTop; drawWizard(); $('.wiz-body').scrollTop = y; return;
    }
    const k = b.dataset.wzIn; if (!k) return;
    if (k === 'name') { W.name = b.value.trim().slice(0, 30); const s = $('.wiz-sum b'); if (s) s.textContent = W.name || 'Yeni karakter'; return; }
    if (k.startsWith('base-')) { const a = k.slice(5); let v = parseInt(b.value, 10); if (isNaN(v)) v = 10; W.base[a] = Math.max(3, Math.min(18, v)); }
    else if (k === 'armor') { W.armor = b.value; eqEdited = true; }
    else if (k === 'shield') { W.shield = b.checked; eqEdited = true; }
    else if (k === 'items') { W.items = b.value.slice(0, 5000); eqEdited = true; return; }
    else if (k === 'gold') { W.gold = Math.max(0, parseInt(b.value, 10) || 0); return; }
    else if (k === 'photo' && b.files[0]) {
      try { const r = await App.processImage(b.files[0], 256, true, 0.85); W.avatar = Object.assign({}, W.avatar, { kind: 'img', img: App.addImg(r.url) }); }
      catch (err) { App.toast(err.message, 'err'); }
      b.value = '';
    }
    const y = $('.wiz-body').scrollTop; drawWizard(); $('.wiz-body').scrollTop = y;
  });
  document.addEventListener('input', e => {
    const b = e.target.closest('[data-wz-in="name"]'); if (!b || !W) return;
    W.name = b.value.slice(0, 30);
  });
  function saveWizard() {
    const o = R.compute(W);
    W.name = (W.name || '').trim();
    if (!W.name) { step = 0; drawWizard(); App.toast('Karakterine bir ad ver.', 'err'); return; }
    if (W._method === 'arr' && new Set(D.ABIL.map(([a]) => W.base[a])).size < 6) { step = stepsFor().findIndex(s => s[0] === 'abil'); drawWizard(); App.toast('Yetenek puanlarında aynı sayı iki kez var.', 'err'); return; }
    W.level = o.lvl;
    if (!isNew) {
      // Sihirbaz açıkken başkası karakteri değiştirmiş olabilir (GM can düşürdü vb.):
      // sihirbazda dokunulmayan alanları güncel halinden al.
      const live = S.chars[W.id];
      if (!live) { closeWizard(); App.toast('Bu karakter bu arada silinmiş.', 'err'); return; }
      const orig = JSON.parse(W0 || '{}');
      Object.keys(live).forEach(k => { if (k !== 'v' && JSON.stringify(W[k]) === JSON.stringify(orig[k])) W[k] = deep(live[k]); });
      W.v = live.v;
    }
    if (W.hp.cur != null) W.hp.cur = Math.min(W.hp.cur, o.maxHp);
    const c = deep(W); delete c._tmp;
    const first = isNew;
    closeWizard();
    App.setChar(c);
    S.ui.charId = c.id;
    App.showTab('sheet'); App.render();
    App.toast(first ? c.name + ' hazır! "Haritaya koy" ile tokenını yerleştir.' : 'Kaydedildi.');
  }
})();
