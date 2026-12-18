/* Müzik ve ortam sesi (yalnızca GM): YouTube'daki hazır listelerden birine dokununca küçük bir
   oynatıcı açılır ve döngüde çalar. Hiçbir şey ağa (MQTT) gitmez, oyunculara gönderilmez; sesi GM
   kendi hoparlöründen verir. Videolar YouTube'un kendi oynatıcısında (youtube-nocookie) çalar,
   hiçbir ses indirilmez. GM kendi linklerini de ekleyebilir; bunlar yalnızca bu tarayıcıda durur. */
(function () {
  const App = window.App;
  const { $, $$, esc } = App;
  const Music = App.Music = {};
  const ID_RE = /^[A-Za-z0-9_-]{11}$/;
  const MINE = 'masa-muzik-v1';

  // [kategori anahtarı, ad, [[video, kısa ad, kanal, süre], ...]]  Hepsi YouTube'da yerleştirmeye açık (Aralık 2026'da denendi).
  Music.CATS = [
    ['tavern', 'Taverna', [['KecVJnJcSI4', 'Kalabalık taverna', 'Michael Ghelfi', '1 sa'], ['orgikrTCKTc', 'Sıcak bir han', 'Bardify', '1 sa'], ['EULoybB2Nsw', 'Mahalle tavernası', 'Sword Coast Soundscapes', '3 sa'], ['u2jLHdpo2AQ', 'Bira ve hikâyeler', 'Bardify', '1 sa']]],
    ['town', 'Şehir ve pazar', [['WJrqwa6tMQY', 'Ortaçağ şehri', 'Michael Ghelfi', '1 sa'], ['-r9cvBWjGKM', 'Pazar yeri', 'Bardify', '1 sa'], ['NeOg8iCFfTA', 'Gündüz kasaba meydanı', 'Sword Coast Soundscapes', '3 sa'], ['8u9ZC8WLIiU', 'Şenlikli kasaba', 'Bardify', '1 sa']]],
    ['travel', 'Yolculuk', [['bLZApMsorjA', 'Vahşi doğada yol', 'Bardify', '1 sa'], ['fIH24cYfQCw', 'Yolculuk başlıyor', 'Francis Bonin', '1 sa'], ['uIH1tIWmhOE', 'Gezginlik', 'Michael Ghelfi', '2 sa'], ['bIMy2hLMZnw', 'Harikalar', 'Michael Ghelfi', '1 sa']]],
    ['forest', 'Orman', [['HAw37tUHcOo', 'Gündüz orman', 'Michael Ghelfi', '1 sa'], ['F8bYaMoQ2sM', 'Orman', 'Bardify', '1 sa'], ['qrqzMy2gF8g', 'Sakin orman', 'Sword Coast Soundscapes', '3 sa'], ['4Y6n-1XQSfE', 'Gizemli orman', 'Bardify', '1 sa']]],
    ['campfire', 'Kamp ateşi', [['imxILmKjjCQ', 'Ormanda gece ateşi', 'Michael Ghelfi', '1 sa'], ['ww8E0MR6AjQ', 'Kamp ateşi', 'Bardify', '1 sa'], ['7KFoj-SOfHs', 'Ormanda gece kampı', 'Sword Coast Soundscapes', '3 sa'], ['7NAkS03vxkI', 'Ateş başı sohbet', 'Michael Ghelfi', '3 sa']]],
    ['dungeon', 'Zindan', [['nhP7goJYSmc', 'Gizemli zindan', 'Michael Ghelfi', '1 sa'], ['KZNoPUbaVnk', 'Ürkütücü zindan', 'Bardify', '1 sa'], ['wScEFaoqwPM', 'Zindan', 'Sword Coast Soundscapes', '3 sa'], ['OKlEcZ_2dsI', 'Canavarlarla dolu zindan', 'Michael Ghelfi', '1 sa']]],
    ['cave', 'Mağara', [['H0cF3t01T-w', 'Nemli karanlık mağara', 'Michael Ghelfi', '1 sa'], ['OtfgXgclSxU', 'Mağara', 'Bardify', '1 sa'], ['NMUoicf5kYw', 'Yeraltı dünyası', 'Sword Coast Soundscapes', '3 sa'], ['LAO0LoXDQLs', 'Tekinsiz mağara', 'Bardify', '1 sa']]],
    ['combat', 'Savaş', [['8Q7cioftmKs', 'Pusu!', 'Bardify', '1 sa'], ['sd1Otp7s1Fk', 'Baskın!', 'Bardify', '1 sa'], ['YNtJNhgMhsE', 'Öncü kuvvet', 'Michael Ghelfi', '1 sa'], ['A48QqpWKWG8', 'Usta', 'Michael Ghelfi', '1 sa']]],
    ['boss', 'Büyük düşman', [['mWT11B_-sjQ', 'Son düşman', 'Bardify', '1 sa'], ['tBI63CPbW9c', 'Zindanın efendisi', 'Bardify', '1 sa'], ['-Y-jqPtV3kw', 'Ejderha savaşı', 'Michael Ghelfi', '1 sa'], ['5pSnPBv8LMY', 'Felaket', 'Michael Ghelfi', '1 sa']]],
    ['mystery', 'Gizem', [['EApZmmYg_oQ', 'Gerilim', 'Bardify', '1 sa'], ['0ZXWMed2IZE', 'Hayalet mağaralar', 'Michael Ghelfi', '1 sa'], ['7wBzL62Va1k', 'Bir sırrı araştırmak', 'Bardify', '1 sa'], ['l-vpJVMWUvk', 'Sırlar açığa çıkıyor', 'Francis Bonin', '1 sa']]],
    ['horror', 'Korku', [['4ZelokMWpCk', 'Lanetli kale', 'Michael Ghelfi', '1 sa'], ['jq25tr26xnA', 'Perili konak', 'Bardify', '1 sa'], ['6SMhi8G_pSo', 'Lanetli orman', 'Michael Ghelfi', '1 sa'], ['izLY7u-Q5yA', 'Kozmik dehşet', 'Bardify', '1 sa']]],
    ['sad', 'Hüzün', [['ofRMvTxQCHI', 'Veda', 'Bardify', '1 sa'], ['sRAXOqNB-UI', 'Bir söz', 'Michael Ghelfi', '1 sa'], ['3nsyBktjdYs', 'Hüzünlü yolculuk', 'Bardify', '1 sa'], ['mFsQpCjRyvY', 'Son vedalaşma', 'Bardify', '1 sa']]],
    ['sea', 'Deniz ve gemi', [['ZNz7yFEHtDs', 'Fırtınada gemi', 'Michael Ghelfi', '1 sa'], ['f43ANvCEltQ', 'Fırtınada gemi', 'Sword Coast Soundscapes', '3 sa'], ['uPAfgWAb6Qo', 'Gemi', 'Bardify', '1 sa'], ['MG1E6sVbNYE', 'Dalgalı deniz', 'Michael Ghelfi', '3 sa']]],
    ['rain', 'Yağmur ve fırtına', [['2wqf6nvML7Y', 'Yağmur ve gök gürültüsü', 'Michael Ghelfi', '1 sa'], ['KSSpVMIgN2Y', 'Yağmurda', 'Sword Coast Soundscapes', '3 sa'], ['hzJTZgGtAVU', 'Yağmur', 'Bardify', '1 sa'], ['fGRh_hIpDt4', 'Gerçekçi yağmur', 'Michael Ghelfi', '1 sa']]],
    ['castle', 'Kale ve saray', [['jpg8PdkeOWc', 'Kale odası', 'Michael Ghelfi', '3 sa'], ['BwV1azM1Ifw', 'Saray koridorları', 'Michael Ghelfi', '1 sa'], ['ulplqXTp4R0', 'Balo gecesi', 'Bardify', '1 sa'], ['qj0boS-gQTY', 'Soylular eğleniyor', 'Michael Ghelfi', '1 sa']]],
    ['temple', 'Tapınak', [['bftJ2fahn74', 'Yaşam tapınağı', 'Michael Ghelfi', '1 sa'], ['6H2JbT4BRDU', 'Şehir tapınağı', 'Bardify', '1 sa'], ['tZBV2JJ20Hw', 'Ay tapınağı', 'Michael Ghelfi', '1 sa'], ['5BRD6wBRW0Y', 'Karanlık tapınak', 'Michael Ghelfi', '1 sa']]]
  ];

  // ---------- GM'in kendi listesi (yalnızca bu tarayıcıda) ----------
  function mine() { try { const a = JSON.parse(localStorage.getItem(MINE) || '[]'); return Array.isArray(a) ? a.filter(x => x && ID_RE.test(x.id)).map(x => ({ id: x.id, n: String(x.n || 'YouTube videosu').slice(0, 80) })) : []; } catch (e) { return []; } }
  function saveMine(a) { try { localStorage.setItem(MINE, JSON.stringify(a.slice(0, 40))); } catch (e) { /* dolu ya da kapalı */ } }
  Music.parseId = function (s) {
    s = String(s || '').trim(); if (ID_RE.test(s)) return s;
    let u; try { u = new URL(s); } catch (e) { return null; }
    const h = u.hostname.replace(/^www\.|^m\.|^music\./, '');
    let id = null;
    if (h === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
    else if (h === 'youtube.com' || h === 'youtube-nocookie.com') id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/) || [])[1];
    return id && ID_RE.test(id) ? id : null;
  };

  // ---------- Oynatıcı (sayfada bir kez kurulur; GM paneli yeniden çizilse de çalmaya devam eder) ----------
  let now = null; // { id, n }
  function dock() {
    let d = $('#musicdock');
    if (!d) {
      d = document.createElement('div'); d.id = 'musicdock'; d.className = 'musicdock'; d.hidden = true;
      d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Müzik oynatıcı');
      d.innerHTML = `<div class="md-head"><span class="md-note" aria-hidden="true">♪</span><b class="md-title"></b>
        <button class="md-btn" data-md="small" aria-label="Küçült" aria-pressed="false">–</button>
        <button class="md-btn" data-md="side" aria-label="Öbür köşeye al">⇆</button>
        <button class="md-btn" data-md="stop" aria-label="Müziği kapat">✕</button></div>
        <div class="md-frame"></div><p class="md-hint">Ses düzeyini videonun içinden ayarla. Yalnızca sen duyarsın; oyunculara gitmez.</p>`;
      document.body.appendChild(d);
      // Telefonda küçük başlar, haritayı kapatmasın; + ile büyür.
      if (window.matchMedia && matchMedia('(max-width: 899px)').matches) { d.classList.add('small'); const k = $('[data-md="small"]', d); k.textContent = '+'; k.setAttribute('aria-pressed', 'true'); k.setAttribute('aria-label', 'Büyüt'); }
      d.addEventListener('click', e => {
        const b = e.target.closest('[data-md]'); if (!b) return;
        if (b.dataset.md === 'stop') Music.stop();
        if (b.dataset.md === 'side') d.classList.toggle('other');
        if (b.dataset.md === 'small') { const on = d.classList.toggle('small'); b.setAttribute('aria-pressed', on); b.textContent = on ? '+' : '–'; b.setAttribute('aria-label', on ? 'Büyüt' : 'Küçült'); }
      });
    }
    return d;
  }
  Music.play = function (id, name) {
    if (!App.isGM() || !ID_RE.test(id)) return;
    const d = dock();
    now = { id, n: name || 'Müzik' };
    $('.md-title', d).textContent = now.n;
    const src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&loop=1&playlist=${id}&rel=0&playsinline=1`;
    $('.md-frame', d).innerHTML = `<iframe src="${src}" title="${esc(now.n)}" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    d.hidden = false;
    mark();
  };
  Music.stop = function () { const d = $('#musicdock'); if (d) { $('.md-frame', d).innerHTML = ''; d.hidden = true; } now = null; mark(); };
  function mark() { $$('[data-song]').forEach(b => { const on = !!now && b.dataset.song === now.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }

  // ---------- GM paneli bölümü ----------
  let cat = 'tavern';
  function listHTML() {
    if (cat === 'mine') {
      const a = mine();
      return `<form class="mus-add" data-musadd><input name="u" placeholder="YouTube linkini yapıştır" aria-label="YouTube linki" autocomplete="off"><button class="btn">Ekle</button></form>
        ${a.length ? a.map(x => `<div class="song-row"><button class="song" data-song="${x.id}" data-songn="${esc(x.n)}" aria-pressed="false"><b>${esc(x.n)}</b></button><button class="md-btn" data-musdel="${x.id}" aria-label="${esc(x.n)} listeden çıkar">✕</button></div>`).join('') : '<p class="muted small">Henüz bir şey eklemedin. Linkler yalnızca bu tarayıcıda saklanır.</p>'}`;
    }
    const c = Music.CATS.find(x => x[0] === cat) || Music.CATS[0];
    return c[2].map(([id, n, by, len]) => `<button class="song" data-song="${id}" data-songn="${esc(n)}" aria-pressed="false"><b>${esc(n)}</b><span>${esc(by)} · ${esc(len)}</span></button>`).join('');
  }
  function drawList(sec) { const l = $('.songlist', sec); if (l) { l.innerHTML = listHTML(); mark(); } $$('[data-muscat]', sec).forEach(b => b.setAttribute('aria-pressed', b.dataset.muscat === cat)); }
  App.mounts.music = function (sec) {
    sec.innerHTML = `<h3>Müzik ve ortam sesi</h3>
      <p class="muted small">Bir sahne seç, bir parçaya dokun: döngüde çalar. Sesi sen verirsin, oyunculara bir şey gitmez.</p>
      <div class="muscats" role="group" aria-label="Sahne">${Music.CATS.map(([k, n]) => `<button class="chip" data-muscat="${k}" aria-pressed="false">${esc(n)}</button>`).join('')}<button class="chip" data-muscat="mine" aria-pressed="false">Senin listen</button></div>
      <div class="songlist"></div>`;
    drawList(sec);
  };

  document.addEventListener('click', e => {
    const t = e.target;
    const c = t.closest('[data-muscat]'); if (c) { cat = c.dataset.muscat; drawList(c.closest('[data-sec]')); return; }
    const s = t.closest('[data-song]'); if (s) { if (now && now.id === s.dataset.song) Music.stop(); else Music.play(s.dataset.song, s.dataset.songn); return; }
    const del = t.closest('[data-musdel]'); if (del) { saveMine(mine().filter(x => x.id !== del.dataset.musdel)); drawList(del.closest('[data-sec]')); }
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest('[data-musadd]'); if (!f) return;
    e.preventDefault();
    const id = Music.parseId(f.u.value);
    if (!id) return App.toast('Bu bir YouTube linki gibi durmuyor. Videonun adres çubuğundaki linki kopyala.', 'err');
    const sec = f.closest('[data-sec]');
    let n = 'YouTube videosu';
    try { const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id)); if (r.ok) { const j = await r.json(); if (j && typeof j.title === 'string') n = j.title.slice(0, 80); } else if (r.status === 401 || r.status === 403) App.toast('Bu video başka sitelerde oynatılmaya kapalı olabilir; yine de ekledim.', 'err'); } catch (err) { /* adı alınamazsa genel ad kalır */ }
    const a = mine().filter(x => x.id !== id); a.unshift({ id, n }); saveMine(a);
    drawList(sec); App.toast('Listene eklendi.');
  });
})();
