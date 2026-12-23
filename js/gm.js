/* GM ekranı: Oyun (grup, sıra, zar isteme), Sahne (harita, sis, perde, kayıtlı sahneler), Canavar, Ayarlar.
   Oyuncu tarafında yalnızca "GM senden zar istiyor" kartını gösterir. */
(function () {
  const App = window.App, D = window.D, R = window.R;
  const { $, $$, esc, deep, uid } = App;
  const S = App.S;
  const GM = App.GM = {};
  const ON = v => (v ? 'on' : '');

  // ================= Zar isteme =================
  // GM: "Algı zarı atın" → oyuncunun ekranında tek düğmelik kart çıkar.
  const askLabel = a => a.k === 'init' ? 'İnisiyatif' : a.k === 'skill' ? (D.SKILLS[a.v] || ['?'])[0] : a.k === 'save' ? (D.ABN[a.v] || '?') + ' kurtarması' : (D.ABN[a.v] || '?') + ' kontrolü';
  GM.askLabel = askLabel;
  const okAsk = a => a && typeof a.id === 'string' && /^[a-z0-9]{2,20}$/i.test(a.id) && ((a.k === 'init') || (a.k === 'skill' && Object.prototype.hasOwnProperty.call(D.SKILLS, a.v)) || ((a.k === 'save' || a.k === 'check') && Object.prototype.hasOwnProperty.call(D.ABN, a.v))) && Array.isArray(a.to);
  App.receiveAsk = function (a) {
    if (!S.me || App.isGM() || !okAsk(a) || Date.now() - (+a.ts || 0) > 600000) return;
    App.myChars().filter(c => a.to.includes(c.id)).forEach(c => {
      S.asks = S.asks.filter(x => !(x.k === a.k && x.v === a.v && x.cid === c.id));
      S.asks.push({ id: a.id, k: a.k, v: a.v, cid: c.id });
    });
    renderAsks(); try { navigator.vibrate && navigator.vibrate(80); } catch (e) { }
  };
  function renderAsks() {
    S.asks = S.asks.filter(a => S.chars[a.cid]);
    App.setHTML($('#asks'), S.asks.map((a, i) => `<div class="ask"><span><small>GM senden zar istiyor${App.myChars().length > 1 ? ' · ' + esc(S.chars[a.cid].name) : ''}</small><b>${esc(askLabel(a))}</b></span><button class="btn primary" data-ask="${i}">Zar at</button><button class="icon" data-askx="${i}" aria-label="Kapat">✕</button></div>`).join(''));
  }
  function answer(c, a) {
    if (a.k === 'init') { App.rollInitFor(c); return; }
    App.Sheet.rollKind(c, a.k, a.v, a.id);
  }
  function sendAsk(k, v, dc, ids) {
    const a = { id: uid('q'), ts: Date.now(), k, v, to: ids };
    S.sent.unshift(Object.assign({ dc: dc || 0, res: {} }, a)); S.sent = S.sent.slice(0, 4);
    Net.event('e/ask', a); GM.render(); App.toast(askLabel(a) + ' istendi.');
  }
  App.askResult = function (r) { const a = S.sent.find(x => x.id === r.ask); if (a && r.cid) { a.res[r.cid] = r.lines[0].total; GM.render(); } };

  // ================= Oyun sekmesi =================
  const pcs = () => Object.values(S.chars).filter(c => !c.npc);
  const hpOf = (c, o) => c.hp.cur == null ? o.maxHp : Math.min(c.hp.cur, o.maxHp);
  const askUI = { k: 'skill:perception', dc: '', who: 'all' };
  GM.renderPlay = function (el) {
    const party = pcs(), I = S.init;
    const players = App.players().filter(([, p]) => p.role !== 'gm' && App.isOn(p));
    const noChar = players.filter(([pid]) => !party.some(c => c.owner === pid));
    const ready = party.filter(c => c.ready).length;
    const onMap = c => Object.values(S.toks).some(t => t.charId === c.id);
    const off = party.filter(c => !onMap(c));
    const opts = [['Beceri', Object.entries(D.SKILLS).map(([k, s]) => ['skill:' + k, s[0]])], ['Kurtarma', D.ABIL.map(([k, n]) => ['save:' + k, n + ' kurtarması'])], ['Yetenek', D.ABIL.map(([k, n]) => ['check:' + k, n + ' kontrolü'])]];
    App.sections(el, [
      { id: 'pwwarn', card: false, html: App.pwOK && !S.meta.gk ? '<div class="note warnbox"><b>Bu masada GM şifresi yok.</b> Linki olan biri GM olarak girebilir. <button class="btn small" data-act="gmpw">Şifre koy</button></div>' : '' },
      { id: 'party', html: `<div class="init-head"><h2>Grup</h2><span class="muted small">${party.length ? `${ready}/${party.length} hazır` : ''}</span></div>
        ${party.length ? party.map(c => {
          const o = R.compute(c), hp = hpOf(c, o), miss = R.missing ? R.missing(c) : [];
          return `<div class="gp ${hp === 0 ? 'down' : ''}"><button class="gp-main" data-gm="open" data-id="${c.id}"><img src="${App.avatarURL(c)}" alt=""><span><b>${esc(c.name || 'İsimsiz')}</b><small>${esc(o.sp.n)} ${esc(o.cl.n)} ${o.lvl} · ${esc(App.ownerLabel(c))}</small>${App.hpBar(hp, o.maxHp)}</span></button>
            <span class="gp-stats"><i title="Zırh Sınıfı">AC <b>${o.ac}</b></i><i title="Pasif Algı">Algı <b>${o.passive}</b></i>${o.cast ? `<i title="Büyü kurtarma zorluğu">DC <b>${o.cast.dc}</b></i>` : ''}</span>
            <span class="gp-tags">${c.ready ? '<em class="t-ok">Hazır</em>' : '<em>Hazırlanıyor</em>'}${miss.length ? `<em class="t-warn" title="${esc(miss.join(', '))}">Eksik: ${esc(miss[0])}</em>` : ''}${c.cond.map(k => `<em>${esc((D.CONDITIONS[k] || [k])[0])}</em>`).join('')}</span>
            <span class="gp-act"><button class="btn small dmg" data-gm="dmg" data-id="${c.id}">Hasar</button><button class="btn small heal" data-gm="heal" data-id="${c.id}">İyileş</button></span></div>`;
        }).join('') : '<p class="empty">Henüz karakter yok. Oyunculara linki gönder; girince karakterlerini kurarlar.</p>'}
        ${noChar.length ? `<p class="small muted">${noChar.map(([, p]) => esc(p.name) + (p.st === 'wiz' ? ' karakterini oluşturuyor' : ' masada, karakteri yok')).join(' · ')}</p>` : ''}
        <div class="btnrow">${off.length ? `<button class="btn primary" data-gm="placeall">${off.length === party.length ? 'Herkesi haritaya koy' : off.length + ' kişiyi haritaya koy'}</button>` : ''}
          <button class="btn" data-gm="newpc">Karakter ekle</button>${party.length ? '<button class="btn" data-gm="restall">Herkes uzun dinlensin</button>' : ''}</div>` },
      { id: 'initsec', html: `${App.initHTML()}<div class="btnrow">
          ${I.list.length ? `<button class="btn primary" data-act="initnext">${I.started ? 'Sıradaki ›' : 'Savaşı başlat'}</button>${I.started ? '<button class="btn" data-act="initprev">‹ Geri</button>' : ''}` : ''}
          ${party.some(c => !I.list.some(e => e.charId === c.id)) ? `<button class="btn ${I.list.length ? '' : 'primary'}" data-gm="askinit">Herkesten inisiyatif iste</button>` : ''}
          <button class="btn" data-gm="monInit">Canavarlar için at</button>
          ${I.list.length ? '<button class="btn danger-q" data-act="initclear">Savaşı bitir</button>' : ''}</div>${App.GMT.difficulty()}` },
      { id: 'show', html: `<div class="init-head"><h3>Oyunculara göster</h3><button class="btn small" data-gmt="hand">${S.meta.hand ? 'Değiştir ya da kaldır' : 'Yazı ya da resim göster'}</button></div>${S.meta.hand ? `<p class="small muted">Şu an: ${esc(S.meta.hand.t || (S.meta.hand.x || 'resim').slice(0, 60))}</p>` : ''}` },
      { id: 'ask', html: `<h3>Oyunculardan zar iste</h3><p class="muted small">Oyuncunun ekranında "Zar at" düğmesi çıkar. Zorluk (DC) yazarsan kimin başardığını burada görürsün; oyuncular zorluğu görmez.</p>
        <div class="askform"><select data-gmin="k" aria-label="Hangi zar">${opts.map(([g, l]) => `<optgroup label="${g}">${l.map(([v, n]) => `<option value="${v}" ${askUI.k === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select>
        <select data-gmin="who" aria-label="Kimden"><option value="all">Herkesten</option>${party.map(c => `<option value="${c.id}" ${askUI.who === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        <input type="number" data-gmin="dc" min="0" max="40" placeholder="DC" aria-label="Zorluk" value="${esc(askUI.dc)}"><button class="btn primary" data-gm="ask">İste</button></div>
        <p class="small muted">Kolay 10 · Orta 15 · Zor 20 · Çok zor 25</p>
        ${S.sent.map(a => `<div class="askres"><b>${esc(askLabel(a))}${a.dc ? ' · DC ' + a.dc : ''}</b>${a.to.map(id => { const c = S.chars[id]; if (!c) return ''; const v = a.res[id]; return `<span class="${v === undefined ? '' : a.dc ? (v >= a.dc ? 't-ok' : 't-bad') : ''}">${esc(c.name)}: ${v === undefined ? `<button class="linkbtn" data-gm="rollfor" data-id="${id}" data-q="${a.id}">bekleniyor (ben atayım)</button>` : v + (a.dc ? (v >= a.dc ? ' başardı' : ' başaramadı') : '')}</span>`; }).join('')}</div>`).join('')}` }
    ]);
  };

  // ================= Sahne sekmesi =================
  function renderScene() {
    const el = $('#tab-scene'); if (!el) return;
    const m = S.meta, g = m.grid || {}, fog = m.fog || {}, cur = m.curtain || {};
    App.sections(el, [
      { id: 'now', html: `<h2>Şu anki sahne</h2>
        <p>${m.map && m.map.img ? `<b>${esc(m.map.name || 'Yüklediğin harita')}</b> <span class="muted small">masada</span>` : '<span class="muted">Harita yok; tokenlar düz masada durur.</span>'}</p>
        <label class="switch"><input type="checkbox" data-gmin="curtain" ${cur.on ? 'checked' : ''}><span><b>Perde</b><small>Oyuncular haritayı görmez; sen arkada sahneyi hazırlarsın.</small></span></label>
        ${cur.on ? `<label class="field">Perdede yazsın<input data-gmin="curmsg" maxlength="120" value="${esc(cur.msg || '')}" placeholder="ör. Kapının ardında sizi ne bekliyor?"></label>` : ''}
        <label class="switch ${m.map ? '' : 'dis'}"><input type="checkbox" data-gmin="fog" ${fog.on ? 'checked' : ''} ${m.map ? '' : 'disabled'}><span><b>Savaş sisi</b><small>Oyuncular yalnızca senin açtığın yerleri görür. Haritanın solundaki fırçayla aç.</small></span></label>
        ${fog.on ? `<label class="switch sub"><input type="checkbox" data-gmin="fogauto" ${fog.auto ? 'checked' : ''}><span><b>Oyuncular yürüdükçe açılsın</b><small>Her karakterin 6 m çevresi kendiliğinden açılır (duvarların arkası da).</small></span></label>
          <div class="btnrow"><button class="btn small" data-gm="fogall" data-v="1">Hepsini aç</button><button class="btn small" data-gm="fogall" data-v="0">Hepsini kapat</button></div>` : ''}
        <div class="btnrow"><button class="btn" data-gm="savescene">Bu sahneyi kaydet</button>${m.map && m.map.img ? '<button class="btn danger-q" data-act="mapdel">Haritayı kaldır</button>' : ''}</div>` },
      { id: 'jump', card: false, html: `<div class="jump"><span>Şuraya git:</span>${[['maps', 'Hazır haritalar'], ['map', 'Kendi haritan'], ['music', 'Müzik ve sesler']].map(([k, n]) => `<button class="chip" data-jump="scene:${k}">${n}</button>`).join('')}</div>` },
      { id: 'scenes', html: `<h3>Kayıtlı sahneler</h3><p class="muted small">Oyundan önce haritayı ve canavarları hazırla, kaydet; sırası gelince tek dokunuşla aç. Yalnızca bu tarayıcıda durur, yedek dosyasına da girer.</p>
        ${S.scenes.length ? `<ul class="scenelist">${S.scenes.map(x => `<li><button class="sc-main" data-gm="loadscene" data-id="${x.id}"><b>${esc(x.name)}</b><small>${esc((x.map && x.map.name) || 'haritasız')} · ${x.toks.length} canavar${x.fog && x.fog.on ? ' · sisli' : ''}</small></button><button class="icon" data-gm="delscene" data-id="${x.id}" aria-label="Sahneyi sil">✕</button></li>`).join('')}</ul>` : '<p class="empty small">Henüz sahne yok.</p>'}` },
      { id: 'maps' },
      { id: 'map', html: `<h3>Kendi haritan ve kareler</h3>
        <div class="btnrow"><label class="btn file">Harita resmi yükle<input type="file" accept="image/*" data-act="mapfile" hidden></label></div>
        <label class="check"><input type="checkbox" data-act="gridon" ${g.on ? 'checked' : ''}> Kareleri göster ve tokenları kareye oturt</label>
        <details class="more"><summary>Kareleri haritaya oturt</summary>
        <label class="range">Kare boyu <input type="range" min="20" max="200" value="${g.size || 70}" data-act="gridsize"><b>${g.size || 70}px</b></label>
        <label class="range">Yatay kaydır <input type="range" min="0" max="${g.size || 70}" value="${g.ox || 0}" data-act="gridox"><b>${g.ox || 0}</b></label>
        <label class="range">Dikey kaydır <input type="range" min="0" max="${g.size || 70}" value="${g.oy || 0}" data-act="gridoy"><b>${g.oy || 0}</b></label>
        <p class="muted small">Haritadaki çizgilerle örtüşene kadar oynat. Hazır haritalarda buna gerek yok.</p></details>` },
      { id: 'music' }
    ]);
  }

  // ================= Canavar sekmesi =================
  function renderMon() {
    const el = $('#tab-mon'); if (!el) return;
    const npcs = Object.values(S.toks).filter(t => t.kind === 'npc').sort((a, b) => a.name.localeCompare(b.name, 'tr', { numeric: true }));
    App.sections(el, [
      { id: 'onmap', html: `<h2>Haritadakiler</h2>${npcs.length ? `<ul class="npclist">${npcs.map(t => `<li class="${t.hid ? 'hid' : ''}"><button class="np-main" data-gm="seltok" data-id="${t.id}"><b>${esc(t.name)}</b>${App.hpBar(t.hp, t.maxHp)}</button><button class="chip ${ON(t.hid)}" data-gm="hidtok" data-id="${t.id}" aria-pressed="${!!t.hid}">${t.hid ? 'Gizli' : 'Görünür'}</button></li>`).join('')}</ul>
        <div class="btnrow"><button class="btn small" data-gm="hidall" data-v="0">Hepsini göster</button><button class="btn small" data-gm="hidall" data-v="1">Hepsini gizle</button><button class="btn small danger-q" data-gm="clearnpc">${npcs.some(t => t.hp <= 0) ? 'Düşenleri kaldır' : 'Hepsini kaldır'}</button></div>` : '<p class="empty">Haritada canavar yok. Aşağıdan ekle.</p>'}${App.GMT.difficulty()}` },
      { id: 'bestiary' },
      { id: 'npc', once: 1, html: `<details class="npc-own"><summary><b>Kendi canavarını yaz</b> <span class="muted small">(listede olmayan bir NPC için)</span></summary>
        <div class="form2">
          <label>Ad<input data-f="npcname" value="Goblin" maxlength="30"></label>
          <label>HP<input data-f="npchp" type="number" value="7" min="1" max="999"></label>
          <label>AC<input data-f="npcac" type="number" value="15" min="1" max="40"></label>
          <label>İnisiyatif<input data-f="npcinit" type="number" value="2" min="-5" max="15"></label>
          <label>Saldırı bonusu<input data-f="npcatk" type="number" value="4" min="-5" max="20"></label>
          <label>Hasar<input data-f="npcdmg" value="1d6+2" maxlength="20"></label>
          <label>Boyut<select data-f="npcsize"><option value="1">Orta/Küçük (1 kare)</option><option value="2">Büyük (2×2)</option><option value="3">Dev (3×3)</option></select></label>
          <label>Kaç tane<input data-f="npccount" type="number" value="1" min="1" max="12"></label>
        </div>
        <label class="check"><input type="checkbox" data-f="npchide" checked> HP'yi oyunculardan gizle</label>
        <div class="btnrow"><button class="btn primary" data-act="npcadd">Haritaya ekle</button><label class="btn file">Resimle ekle<input type="file" accept="image/*" data-act="npcimg" hidden></label></div></details>` }
    ]);
  }

  // ================= Ayarlar sekmesi =================
  const SETS = [
    ['Neyi görsünler?', [
      ['wound', 'Canavarın durumu', 'Can sayısı yerine "Yaralı", "Zor ayakta" gibi yazar.'],
      ['monName', 'Canavar adları', 'Kapalıysa oyuncular "Bilinmeyen yaratık" görür.'],
      ['monInit', 'Canavarlar savaş sırasında', 'Kapalıysa oyuncular sırada yalnızca kendi grubunu görür.'],
      ['partyHp', 'Arkadaşlarının canı', 'Kapalıysa herkes yalnızca kendi canını görür.'],
      ['seeRolls', 'Arkadaşlarının zarları', 'Kapalıysa herkes yalnızca kendi zarını ve seninkileri görür.']]],
    ['Ne yapabilsinler?', [
      ['move', 'Tokenlarını taşısınlar', 'Kapalıysa tokenları yalnızca sen taşırsın.'],
      ['turnMove', 'Yalnızca sırası gelen taşısın', 'Savaş sürerken geçerlidir.'],
      ['ping', 'Haritaya işaret koysunlar', 'Haritaya çift dokununca herkese görünen halka çıkar.'],
      ['edit', 'Karakterlerini değiştirsinler', 'Kapalıysa sınıf, tür, seviye ve seçimler kilitlenir. Can, büyü ve çanta açık kalır.'],
      ['items', 'Çantalarına eşya eklesinler', 'Kapalıysa eşyaları yalnızca sen verirsin.'],
      ['claim', 'Boştaki karakteri seçebilsinler', 'Açıkken cihazını değiştiren ya da başkasının yerine oynayan listeden karakter seçer. Kapalıyken yalnızca kendi adıyla açılmış karaktere dönebilir.'],
      ['autoPlace', 'Karakteri bitince haritaya konsun', 'Yeni karakterin tokenı kendiliğinden haritaya gelir.']]]
  ];
  function renderSettings() {
    const el = $('#tab-gm'); if (!el) return;
    const link = App.link(), lvl = +App.opt('lvl');
    const players = App.players();
    App.sections(el, [
      { id: 'invite', html: `<h2>Oyuncuları davet et</h2><p class="muted">Linki gönder ya da karekodu okutsunlar. Linkle gelen herkes oyuncu olarak girer.</p>
        <div class="linkbox"><input readonly value="${esc(link)}" aria-label="Masa linki"><button class="btn primary" data-act="copylink">Kopyala</button></div><div class="qr"></div>
        <label class="field">Masanın adı<input data-act="title" maxlength="40" value="${esc(S.meta.title || '')}" placeholder="ör. Cuma one-shot'ı"></label>
        <button class="btn" data-gm="preview">Oyuncu gözüyle aç (yeni sekme)</button>`, after: n => App.drawQR($('.qr', n), link) },
      { id: 'gmpw', html: `<h3>GM şifresi</h3><p class="muted small">${!App.pwOK ? 'Bu tarayıcıda kullanılamıyor (site https ile açılmalı).' : S.meta.gk ? 'Şifre koyulu. Başka bir cihazdan GM olarak girerken sorulur.' : 'Henüz şifre yok: linki olan biri GM olarak girebilir.'}</p>
        ${App.pwOK ? `<button class="btn ${S.meta.gk ? '' : 'primary'}" data-act="gmpw">${S.meta.gk ? 'Şifreyi değiştir' : 'Şifre koy'}</button>` : ''}
        <p class="muted small">Bu, yanlışlıkla GM olarak girilmesini önleyen basit bir kilit. Şifreyi unutursan bu cihazdan değiştirebilirsin.</p>` },
      { id: 'level', html: `<h3>Karakter seviyesi</h3><p class="muted small">Yeni karakterler bu seviyede başlar.</p>
        <div class="seg">${[1, 2, 3, 4, 5].map(l => `<button data-gm="lvl" data-v="${l}" class="${ON(lvl === l)}" aria-pressed="${lvl === l}">${l}</button>`).join('')}<button data-gm="lvl" data-v="0" class="${ON(!lvl)}" aria-pressed="${!lvl}">Oyuncu seçsin</button></div>
        ${pcs().length && lvl ? `<div class="btnrow"><button class="btn" data-gm="lvlall">Masadaki herkesi seviye ${lvl} yap</button></div>` : ''}` },
      ...SETS.map(([t, list], i) => ({ id: 'set' + i, html: `<h3>${t}</h3>${list.map(([k, n, d]) => `<label class="switch"><input type="checkbox" data-act="opt" data-k="${k}" ${App.opt(k) ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('')}` })),
      { id: 'players', html: `<h3>Masadakiler</h3>${players.length ? `<ul class="plist">${players.map(([, p]) => `<li><i class="dot ${App.isOn(p) ? 'on' : ''}"></i>${esc(p.name)} <small>${p.role === 'gm' ? 'GM' : 'oyuncu'}${App.isOn(p) ? '' : ' · çevrimdışı'}</small></li>`).join('')}</ul>` : '<p class="muted">Henüz kimse bağlanmadı.</p>'}` },
      { id: 'save', html: `<h3>Kaydet ve geri yükle</h3><p class="muted small">Her şey kendiliğinden kaydedilir: bu tarayıcıda, sunucuda ve oyuncuların cihazlarında. Sayfayı kapatıp açsan da kaldığın yerden devam edersin. Uzun ara vereceksen bir de dosya olarak indir.</p>
        <div class="btnrow"><button class="btn primary" data-act="export">Yedeği indir</button><label class="btn file">Yedeği geri yükle<input type="file" accept=".json,application/json" data-act="import" hidden></label></div>${App.Session.backupHTML()}
        <button class="btn danger" data-act="reset">Masayı sıfırla…</button>` },
      { id: 'broker', card: false, html: `<p class="muted small">Bağlantı: ${esc(Net.BROKERS[S.broker].n)} (ücretsiz, herkese açık sunucu). Çalışmazsa: <button class="linkbtn" data-act="switchbroker">diğer sunucuya geç</button> (yeni link oluşur).</p>${App.footer()}` }
    ]);
  }
  GM.render = function () { if (!App.isGM()) return; GM.renderPlay($('#tab-init')); renderScene(); renderMon(); renderSettings(); renderTools(); };

  // ================= Harita araçları =================
  function renderTools() {
    const el = $('#gmtools'); el.hidden = !App.isGM(); if (el.hidden) return;
    const B = App.Board, fog = (S.meta.fog || {}).on && S.meta.map, t = B.tool;
    const b = (k, ic, n) => `<button class="gt ${ON(t === k)}" data-gm="tool" data-v="${k}" aria-pressed="${t === k}" title="${n}">${ic === 'rule' ? '<svg class="gi ln" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16L16 3l5 5L8 21z M7 12l2 2 M10 9l3 3 M13 6l2 2"/></svg>' : App.ic(ic)}<span>${n}</span></button>`;
    App.setHTML(el, b('hand', 'u-party', 'Taşı') + b('ruler', 'rule', 'Ölç') + (fog ? b('open', 'u-eye', 'Sis aç') + b('close', 'u-fog', 'Sis kapat') + (t === 'open' || t === 'close' ? `<div class="gt-size">${[1, 3, 5].map(n => `<button data-gm="brush" data-v="${n}" class="${ON(B.brush === n)}" aria-label="Fırça ${n} kare">${n}</button>`).join('')}</div>` : '') : '')
      + ((S.meta.curtain || {}).on ? '<button class="gt on" data-gm="uncurtain">' + App.ic('u-lock') + '<span>Perdeyi aç</span></button>' : ''));
  }
  GM.renderTools = renderTools;

  // ================= Sahneler =================
  GM.saveScene = async function () {
    const name = await App.prompt('Sahneyi kaydet', 'Sahnenin adı', (S.meta.map && S.meta.map.name) || 'Sahne ' + (S.scenes.length + 1)); if (!name || !name.trim()) return;
    const old = S.scenes.find(x => x.name === name.trim());
    const sc = { id: old ? old.id : uid('s'), name: name.trim().slice(0, 40), ts: Date.now(), map: deep(S.meta.map || null), grid: deep(S.meta.grid || {}), fog: deep(S.meta.fog || null), toks: Object.values(S.toks).filter(t => t.kind === 'npc').map(t => { const x = deep(t); delete x.v; return x; }) };
    if (sc.map && sc.map.img && S.imgs[sc.map.img]) App.IDB.set('img:' + sc.map.img, S.imgs[sc.map.img]);
    S.scenes = old ? S.scenes.map(x => x.id === old.id ? sc : x) : S.scenes.concat(sc);
    App.saveGM(); GM.render(); App.toast('"' + sc.name + '" kaydedildi.');
  };
  GM.loadScene = async function (id) {
    const sc = S.scenes.find(x => x.id === id); if (!sc) return;
    if (!await App.confirm('"' + sc.name + '" sahnesine geç?', 'Harita ve canavarlar bu sahneninkilerle değişir. Oyuncuların tokenları kalır. Şu anki hali de otomatik yedeklenir.', 'Geç')) return;
    if (sc.map && sc.map.img && !S.imgs[sc.map.img]) { const d = await App.IDB.get('img:' + sc.map.img); if (d) S.imgs[sc.map.img] = d; }
    App.Session.backup('"' + sc.name + '" açılmadan önce');
    const m = deep(S.meta), old = m.map && m.map.img;
    Object.values(S.toks).forEach(t => { if (t.kind === 'npc') App.delTok(t.id, true); });
    m.map = deep(sc.map); m.grid = deep(sc.grid); m.fog = deep(sc.fog); if (!m.fog) delete m.fog;
    if (sc.map && sc.map.img && sc.map.img !== old) App.publishImg(sc.map.img);
    App.setMeta(m, true); if (old && old !== (sc.map && sc.map.img)) App.deleteImg(old);
    sc.toks.forEach(t => App.setTok(Object.assign(deep(t), { id: uid('t'), v: 0 }), true));
    // Haritanın dışında kalan oyuncuları içeri al
    if (sc.map && sc.map.w) { const g = m.grid, W = Math.floor((sc.map.w - (g.ox || 0)) / g.size), H = Math.floor((sc.map.h - (g.oy || 0)) / g.size); Object.values(S.toks).forEach(t => { if (t.kind === 'pc' && (t.x > W - 1 || t.y > H - 1)) { const at = App.Board.freeCell(Math.min(t.x, W - 2), Math.min(t.y, H - 2), 1); App.setTok(Object.assign({}, t, { x: at.x, y: at.y }), true); } }); }
    App.setInit({ v: S.init.v, list: S.init.list.filter(e => e.charId), turn: 0, round: 1 }, true);
    App.render(); App.showTab('board'); App.Board.fit(true); App.toast('"' + sc.name + '" açıldı.');
  };
  // Tokenı olmayan karakterleri, varsa diğer oyuncuların yanına, yoksa ekranın ortasına koy.
  App.placeChar = function (c, quiet) {
    if (Object.values(S.toks).some(t => t.charId === c.id)) return false;
    const pal = Object.values(S.toks).find(t => t.kind === 'pc'), v = App.Board.viewCenterCell();
    const at = App.Board.freeCell(pal ? Math.round(pal.x) : v.x, pal ? Math.round(pal.y) : v.y, 1, true);
    App.setTok({ id: uid('t'), kind: 'pc', charId: c.id, x: at.x, y: at.y, size: 1 }, quiet); return true;
  };

  // ================= Olaylar =================
  document.addEventListener('click', async e => {
    const k = e.target.closest('[data-ask]');
    if (k) { const a = S.asks.splice(+k.dataset.ask, 1)[0]; renderAsks(); if (a && S.chars[a.cid]) answer(S.chars[a.cid], a); return; }
    const kx = e.target.closest('[data-askx]'); if (kx) { S.asks.splice(+kx.dataset.askx, 1); renderAsks(); return; }
    const b = e.target.closest('[data-gm]'); if (!b || !App.isGM()) return;
    const id = b.dataset.id, v = b.dataset.v, c = id && S.chars[id], t = id && S.toks[id];
    switch (b.dataset.gm) {
      case 'open': S.ui.charId = id; App.showTab('sheet'); App.Sheet.render(); break;
      case 'dmg': case 'heal': {
        const heal = b.dataset.gm === 'heal';
        const n = Math.abs(parseInt(await App.prompt(c.name + (heal ? ' iyileşiyor' : ' hasar alıyor'), 'Miktar', '', 'number'), 10) || 0); if (!n || !S.chars[id]) break;
        const x = deep(S.chars[id]); App.Sheet.applyHp(x, heal ? n : -n); App.setChar(x); break;
      }
      case 'placeall': { const n = pcs().filter(x => App.placeChar(x, true)).length; App.render(); App.showTab('board'); App.toast(n + ' karakter haritaya kondu.'); break; }
      case 'newpc': App.Wizard.start(); break;
      case 'restall': if (await App.confirm('Herkes uzun dinlensin?', 'Bütün karakterlerin canı, büyü slotları ve hakları dolar.', 'Dinlen')) { pcs().forEach(x => App.setChar(App.Sheet.longRest(deep(x)), true)); App.render(); App.toast('Herkes dinlendi.'); } break;
      case 'askinit': { const ids = pcs().filter(x => !S.init.list.some(q => q.charId === x.id)); const on = ids.filter(x => App.isOn(S.pres[x.owner])), off = ids.filter(x => !on.includes(x)); if (on.length) sendAsk('init', '', 0, on.map(x => x.id)); off.forEach(x => App.rollInitFor(x)); break; }
      case 'monInit': Object.values(S.toks).filter(x => x.kind === 'npc' && x.hp > 0 && !S.init.list.some(q => q.tokId === x.id)).forEach(x => { const l = App.d20Line('İnisiyatif', x.init || 0); App.addInit({ name: x.name, n: l.total, tokId: x.id, dex: x.init || 0 }); }); App.toast('Canavarlar sıraya eklendi.'); break;
      case 'ask': { const [kind, val] = askUI.k.split(':'); const ids = askUI.who === 'all' ? pcs().map(x => x.id) : [askUI.who]; if (!ids.length) { App.toast('Masada karakter yok.', 'err'); break; } sendAsk(kind, val, Math.max(0, Math.min(40, parseInt(askUI.dc, 10) || 0)), ids); break; }
      case 'rollfor': { const a = S.sent.find(x => x.id === b.dataset.q); if (a && c) answer(c, a); break; }
      case 'savescene': GM.saveScene(); break;
      case 'loadscene': GM.loadScene(id); break;
      case 'delscene': { const sc = S.scenes.find(x => x.id === id); if (sc && await App.confirm('Sahneyi sil?', '"' + sc.name + '" kayıtlı sahnelerden silinecek. Masadaki harita değişmez.', 'Sil')) { S.scenes = S.scenes.filter(x => x !== sc && x.id !== sc.id); App.saveGM(); GM.render(); } break; }
      case 'fogall': App.Board.fogAll(v === '1'); break;
      case 'tool': App.Board.tool = v; renderTools(); App.Board.render(); break;
      case 'brush': App.Board.brush = +v; renderTools(); break;
      case 'uncurtain': { const m = deep(S.meta); m.curtain = Object.assign({}, m.curtain, { on: 0 }); App.setMeta(m); App.toast('Perde açıldı; oyuncular haritayı görüyor.'); break; }
      case 'seltok': App.showTab('board'); App.Board.focusTok(id); break;
      case 'hidtok': if (t) App.setTok(Object.assign({}, t, { hid: t.hid ? 0 : 1 })); break;
      case 'hidall': Object.values(S.toks).forEach(x => { if (x.kind === 'npc' && !!x.hid !== (v === '1')) App.setTok(Object.assign({}, x, { hid: v === '1' ? 1 : 0 }), true); }); App.render(); break;
      case 'clearnpc': {
        const all = Object.values(S.toks).filter(x => x.kind === 'npc'), dead = all.filter(x => x.hp <= 0), list = dead.length ? dead : all;
        if (!dead.length && !await App.confirm('Bütün canavarları kaldır?', all.length + ' canavar haritadan silinecek.', 'Kaldır')) break;
        const ids = new Set(list.map(x => x.id)); list.forEach(x => App.delTok(x.id, true));
        if (S.init.list.some(q => ids.has(q.tokId))) { const I = deep(S.init), cur = I.list[I.turn]; I.list = I.list.filter(q => !ids.has(q.tokId)); I.turn = Math.max(0, I.list.findIndex(q => cur && q.id === cur.id)); App.setInit(I, true); }
        App.render(); break;
      }
      case 'preview': { const u = location.origin + location.pathname + '?ns=onizleme#' + location.hash.slice(1); window.open(u, '_blank'); break; }
      case 'lvl': App.setOpt('lvl', +v); break;
      case 'lvlall': {
        const L = +App.opt('lvl'); if (!L || !await App.confirm('Herkesi seviye ' + L + ' yap?', 'Eksik kalan seçimler (büyü, beceri gibi) önerilenlerle doldurulur; oyuncular sonra değiştirebilir.', 'Yap')) break;
        pcs().forEach(x => { const n = deep(x); n.level = L; if (R.autoFill) R.autoFill(n); App.setChar(n, true); }); App.render(); App.toast('Herkes seviye ' + L + '.'); break;
      }
    }
  });
  const onIn = e => {
    const b = e.target.closest('[data-gmin]'); if (!b || !App.isGM()) return;
    const k = b.dataset.gmin;
    if (k === 'k' || k === 'dc' || k === 'who') { askUI[k] = b.value; return; }
    if (e.type !== 'change') return;
    const m = deep(S.meta);
    if (k === 'curtain') { m.curtain = Object.assign({}, m.curtain, { on: b.checked ? 1 : 0 }); App.setMeta(m); App.toast(b.checked ? 'Perde kapandı; oyuncular haritayı görmüyor.' : 'Perde açıldı; oyuncular haritayı görüyor.'); }
    if (k === 'curmsg') { m.curtain = Object.assign({}, m.curtain, { msg: b.value.trim().slice(0, 120) }); App.setMeta(m); }
    if (k === 'fog') { m.fog = Object.assign({}, m.fog, { on: b.checked ? 1 : 0 }); if (!b.checked && ['open', 'close'].includes(App.Board.tool)) App.Board.tool = 'hand'; else if (b.checked) App.Board.tool = 'open'; App.setMeta(m); }
    if (k === 'fogauto') { m.fog = Object.assign({}, m.fog, { auto: b.checked ? 4 : 0 }); App.setMeta(m); }
  };
  document.addEventListener('change', onIn); document.addEventListener('input', onIn);
})();
