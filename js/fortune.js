// ===== きょうのしぽぽうらない（何の日・天気・科学の豆知識） =====
(function(){
const $ = (s, r = document) => r.querySelector(s);
// 日付からきまる、毎日かわる数（同じ日は同じ結果）
function seedOf(d, salt = 'ft'){
  // 日付をしっかりまぜて、毎日ちがう結果にする（同じ日は同じ結果）
  const key = `${salt}:${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}:${S.created || 0}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const dayOfYear = d => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
const mdKey = d => `${d.getMonth() + 1}-${d.getDate()}`;
const pad = n => String(n).padStart(2, '0');

// わたしの記念日（はじめに 7/27 ふたりの記念日 を入れておく）
if (!S.myDaysInit) { S.myDays = [{ id: uid(), m: 7, d: 27, name: 'ふたりの記念日' }]; S.myDaysInit = true; save(); }
const myDaysOn = d => (S.myDays || []).filter(x => x.m === d.getMonth() + 1 && x.d === d.getDate());

window.todayFortune = function(d = new Date()){
  const r = seedOf(d);
  const pickR = arr => arr[Math.floor(r() * arr.length)];
  const met = Object.keys(S.dex).filter(id => SPECIES_BY_ID[id]);
  const fairyPool = met.length ? met : SPECIES.filter(s => s.fam !== 'xmas').map(s => s.id);
  const fortune = pickR(FORTUNES), color = pickR(LUCKY_COLORS), item = pickR(LUCKY_ITEMS), action = pickR(LUCKY_ACTIONS);
  const fairy = SPECIES_BY_ID[pickR(fairyPool)], element = pickR(Object.keys(ELEMENTS));
  const sci = DAILY_SCIENCE[dayOfYear(d) % DAILY_SCIENCE.length];
  const kinen = KINENBI[mdKey(d)] || [];
  return { fortune, color, item, action, fairy, element, sci, sciIdx: dayOfYear(d) % DAILY_SCIENCE.length, kinen, mine: myDaysOn(d) };
};
window.fortuneSeenToday = () => S.fortuneSeen === todayStr();

// ---------- 天気（Open-Meteo・登録不要の無料サービス） ----------
const WMO = c => c === 0 ? ['☀️','はれ','sun'] : c <= 2 ? ['🌤','はれ ときどき くもり','sun'] : c === 3 ? ['☁️','くもり','cloud'] : c <= 48 ? ['🌫','きり','cloud']
  : c <= 57 ? ['🌦','きりさめ','rain'] : c <= 67 ? ['🌧','あめ','rain'] : c <= 77 ? ['❄️','ゆき','snow'] : c <= 82 ? ['🌦','にわかあめ','rain'] : c <= 86 ? ['🌨','にわかゆき','snow'] : ['⛈','かみなり','rain'];
function cityNow(){ const w = S.weatherPlace || { name: '東京', lat: 35.69, lon: 139.69 }; return w; }
async function getWeather(force){
  const c = cityNow(), today = todayStr();
  if (!force && S.weatherCache && S.weatherCache.date === today && S.weatherCache.place === c.name) return S.weatherCache;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat.toFixed(2)}&longitude=${c.lon.toFixed(2)}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo&forecast_days=1`;
  const res = await fetch(url); if (!res.ok) throw new Error('weather');
  const j = await res.json(); const dd = j.daily;
  S.weatherCache = { date: today, place: c.name, code: dd.weather_code[0], max: dd.temperature_2m_max[0], min: dd.temperature_2m_min[0], pop: dd.precipitation_probability_max ? dd.precipitation_probability_max[0] : null, at: Date.now() };
  save(); return S.weatherCache;
}
window.todayWeatherKind = () => (S.weatherCache && S.weatherCache.date === todayStr()) ? WMO(S.weatherCache.code)[2] : null;
function weatherAdvice(w){
  const k = WMO(w.code)[2], out = [];
  if (k === 'rain' || (w.pop != null && w.pop >= 50)) out.push('かさを持っていくと安心だよ ☂');
  else if (w.pop != null && w.pop >= 30) out.push('折りたたみがさがあると安心かも');
  if (k === 'snow') out.push('足もとに気をつけてね ⛄');
  if (w.max >= 30) out.push('こまめにお水を飲もうね');
  else if (w.max >= 25) out.push('少しあつくなりそう。日かげで休憩も◎');
  if (w.min <= 5) out.push('あったかくしてね。マフラーや手ぶくろも◎');
  if (!out.length) out.push(k === 'sun' ? 'お日さまをあびて、ひなたぼっこ日和！' : 'おだやかな一日になりそう');
  return out.join('　');
}
function renderWeather(box){
  const c = cityNow();
  box.innerHTML = `<div class="wx-head"><span>🌤 きょうの天気</span><button class="btn soft small" id="wxPlace">📍 ${esc(c.name)}</button></div><div class="wx-body">しらべています…</div>`;
  box.querySelector('#wxPlace').onclick = () => placePicker(box);
  getWeather().then(w => {
    const [ic, name] = WMO(w.code);
    box.querySelector('.wx-body').innerHTML = `<div class="wx-main"><span class="wx-ic">${ic}</span><div><b>${name}</b><div class="wx-t"><span class="hi">${Math.round(w.max)}℃</span> / <span class="lo">${Math.round(w.min)}℃</span>${w.pop != null ? `　☂ ${w.pop}%` : ''}</div></div></div><div class="wx-adv">${weatherAdvice(w)}</div>`;
    if (window.setWorldWeather) setWorldWeather(WMO(w.code)[2]);
  }).catch(() => {
    box.querySelector('.wx-body').innerHTML = `<div class="sub" style="margin:0">天気は、インターネットにつながっているときに見られるよ。${window.self !== window.top ? '（Claudeの画面の中では見られません。公開URLのアプリで見てね）' : ''}</div>`;
  });
}
function placePicker(box){
  openModal(`<h2>📍 天気を見る場所</h2>
    <p class="sub" style="margin-top:6px">天気を調べるときだけ、えらんだ場所（市のあたり）を天気サービス「Open-Meteo」に送ります。ほかの情報は送りません。</p>
    <div class="row" style="margin:8px 0"><button class="btn small" id="wxGeo">📍 いまいる場所にする</button></div>
    <div class="city-grid">${WEATHER_CITIES.map(([n]) => `<button class="chip ${cityNow().name === n ? 'on' : ''}" data-city="${n}">${n}</button>`).join('')}</div>`, c => {
    c.querySelectorAll('[data-city]').forEach(b => b.onclick = () => { const [n, la, lo] = WEATHER_CITIES.find(x => x[0] === b.dataset.city); S.weatherPlace = { name: n, lat: la, lon: lo }; save(); closeModal(); openFortune(); });
    c.querySelector('#wxGeo').onclick = () => {
      if (!navigator.geolocation) { toast('この画面では位置情報が使えないみたい'); return; }
      navigator.geolocation.getCurrentPosition(p => {
        // くわしすぎない場所（小数2けた＝約1km）だけ保存
        S.weatherPlace = { name: 'いまいる場所', lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }; save(); closeModal(); openFortune();
      }, () => toast('位置情報が使えなかったみたい。市をえらんでね'), { timeout: 12000, maximumAge: 600000 });
    };
  });
}

// ---------- うらないカード ----------
window.openFortune = function(){
  const d = new Date(), f = todayFortune(d);
  const first = !fortuneSeenToday();
  S.fortuneSeen = todayStr(); learnFact('gen:' + f.sciIdx); save();
  if (window.updateHomeCard) updateHomeCard();
  const youbi = '日月火水木金土'[d.getDay()];
  openModal(`<div class="ft ${first ? 'flip-in' : ''}">
    <div class="ft-date">${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${youbi}）</div>
    ${f.mine.length ? `<div class="ft-mine">🎉 きょうは <b>${f.mine.map(x => esc(x.name)).join('・')}</b>！ おめでとう 💗</div>` : ''}
    <div class="ft-kinen"><small>きょうは なんの日？</small>${f.kinen.length ? f.kinen.map((k, i) => `<button class="kn" data-kn="${i}">${esc(k)} <i>ⓘ</i></button>`).join('') : '<span>まだ名前のない日。あなたが決めてもいいよ</span>'}<div class="kn-info" id="knInfo"></div></div>
    <div class="ft-luck">
      <div class="ft-fairy">${fairySVG(f.fairy, { mood: 'happy' })}</div>
      <div><div class="ft-title">${f.fortune.t}</div><div class="ft-msg">${f.fortune.m}</div></div>
    </div>
    <div class="ft-grid">
      <div><small>ラッキーカラー</small><b><i class="sw" style="background:${f.color[1]}"></i>${f.color[0]}</b></div>
      <div><small>ラッキーアイテム</small><b>${f.item}</b></div>
      <div><small>ラッキー妖精</small><b>${esc(f.fairy.name)}</b></div>
      <div><small>ラッキー元素</small><b>${f.element} ${ELEMENTS[f.element].name}</b></div>
    </div>
    <div class="ft-act">🍀 きょうのおすすめ：<b>${f.action}</b></div>
    <div class="ft-wx" id="ftWx"></div>
    <div class="fact-card" style="margin-top:10px"><span class="tag">きょうの科学</span><b>${esc(f.sci.t)}</b>　${esc(f.sci.s)}</div>
    <div class="row" style="justify-content:space-between;margin-top:10px"><button class="btn soft small" id="ftMy">🎂 わたしの記念日</button><span class="sub" style="margin:0;font-size:10.5px">うらないは、たのしむための遊びです</span></div>
  </div>`, c => {
    renderWeather(c.querySelector('#ftWx'));
    c.querySelectorAll('[data-kn]').forEach(b => b.onclick = () => {
      const name = f.kinen[+b.dataset.kn], info = KINENBI_INFO[name], box = c.querySelector('#knInfo');
      const open = b.classList.contains('on');
      c.querySelectorAll('.kn').forEach(x => x.classList.remove('on'));
      if (open) { box.classList.remove('show'); return; }
      b.classList.add('on'); sfx('po');
      const q = encodeURIComponent(name.replace(/（.*?）/g, '') + ' 記念日 由来');
      box.innerHTML = `<b>${esc(name)}</b><div>${info ? esc(info) : 'この日の由来は、くわしくのせていません。'}</div>${info ? '' : `<a href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener">🔎 由来をしらべる</a>`}`;
      box.classList.remove('show'); void box.offsetWidth; box.classList.add('show');
    });
    c.querySelector('#ftMy').onclick = openMyDays;
    if (f.mine.length) { sfx('yay'); for (let i = 0; i < 18; i++) setTimeout(() => { const h = document.createElement('div'); h.className = 'ft-heart'; h.textContent = pick(['💗','💕','✨','🎉']); h.style.left = rand(5, 95) + '%'; c.appendChild(h); setTimeout(() => h.remove(), 2200); }, i * 90); }
    else sfx('sparkle');
  });
};

// ---------- きょうのおくりもの（1日1回。連続日数はなし・休んでも何もへりません） ----------
const GIFT_SEEDS = [['H',4],['O',3],['C',3],['N',2],['Na',1],['Cl',1],['He',1],['Mg',1],['S',1],['Ca',1],['Fe',1],['Li',1],['K',1],['Cu',1],['Si',1],['P',1]];
window.maybeGift = function(){
  if (S.giftDay === todayStr()) return;
  if (!document.getElementById('home').classList.contains('active')) return;
  if (!document.getElementById('modal').classList.contains('hidden') || !document.getElementById('birth').classList.contains('hidden')) return;
  showGift();
};
function showGift(){
  const r = seedOf(new Date(), 'gift'); let x = r() * GIFT_SEEDS.reduce((a, g) => a + g[1], 0), seed = 'H';
  for (const [k, w] of GIFT_SEEDS) { x -= w; if (x <= 0) { seed = k; break; } }
  const mine = myDaysOn(new Date()), special = mine.length || (window.isXmasDay && isXmasDay());
  const pt = special ? 30 : 10;
  const giver = SPECIES_BY_ID[pick(Object.keys(S.dex).filter(id => SPECIES_BY_ID[id])) || 'fuwamoko'] || SPECIES[0];
  openModal(`<div class="gift">
    <h2 style="justify-content:center">🎁 きょうのおくりもの</h2>
    <p class="sub" style="text-align:center;margin:4px 0 8px">${esc(giver.name)}が、なにか持ってきてくれたよ。</p>
    <div class="gift-stage"><div class="gift-fairy">${fairySVG(giver, { mood: 'happy' })}</div>
      <button class="gift-box" id="giftBox" aria-label="あける"><svg viewBox="0 0 100 100"><rect x="14" y="44" width="72" height="48" rx="8" fill="#ffb7cf"/><rect x="45" y="44" width="10" height="48" fill="#fff3b0"/><g class="lid"><rect x="8" y="30" width="84" height="18" rx="6" fill="#ff9cc6"/><rect x="45" y="30" width="10" height="18" fill="#fff3b0"/><path d="M50 30 C38 12 22 18 30 28 C34 32 44 31 50 30 C56 31 66 32 70 28 C78 18 62 12 50 30Z" fill="#ffe873"/></g></svg></button></div>
    <div class="gift-out" id="giftOut"><div class="sub" style="text-align:center;margin:0">はこをタップして、あけてみよう</div></div>
  </div>`, c => {
    let opened = false;
    c.querySelector('#giftBox').onclick = () => {
      if (opened) return; opened = true;
      c.querySelector('#giftBox').classList.add('open'); sfx('pon');
      S.giftDay = todayStr(); S.giftCount = (S.giftCount || 0) + 1;
      addPoints(pt, special ? 'とくべつなおくりもの' : 'きょうのおくりもの'); addSeeds({ [seed]: 1 }); save();
      setTimeout(() => { sfx('sparkle');
        c.querySelector('#giftOut').innerHTML = `<div class="gift-items"><div><b class="pt-big" style="font-size:26px">+${pt}</b><small>pt</small></div><div>${atomSVG(seed)}<small>${ELEMENTS[seed].name}のたね</small></div></div>
          ${special ? `<div class="ft-mine" style="margin:8px 0 0">${mine.length ? '💗 ' + mine.map(m => esc(m.name)).join('・') + 'だから、とくべつ！' : '🎄 クリスマスだから、とくべつ！'}</div>` : ''}
          <p class="sub" style="text-align:center;margin:8px 0 0">これまでにもらった日：${S.giftCount}日<br>おやすみした日があっても、なにもへらないよ。</p>
          <div class="row" style="justify-content:center;margin-top:8px"><button class="btn" data-close>ありがとう！</button><button class="btn soft" id="giftFt">🔮 うらないも見る</button></div>`;
        c.querySelector('#giftFt').onclick = () => { closeModal(); openFortune(); };
        if (window.updateHomeCard) updateHomeCard();
      }, 500);
    };
  });
}

// ---------- わたしの記念日 ----------
function openMyDays(){
  const list = (S.myDays || []).slice().sort((a, b) => a.m * 100 + a.d - (b.m * 100 + b.d));
  openModal(`<h2>🎂 わたしの記念日</h2>
    <p class="sub" style="margin-top:6px">その日になると、うらないで「おめでとう」が出ます。この端末の中だけに保存します。</p>
    <div class="hist" style="margin-bottom:10px">${list.map(x => `<div><span>${x.m}月${x.d}日　<b>${esc(x.name)}</b></span><button class="btn soft small" data-del="${x.id}">けす</button></div>`).join('') || '<div><span>まだありません</span></div>'}</div>
    <div class="row"><select class="input" id="mdM">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${i + 1}月</option>`).join('')}</select>
      <select class="input" id="mdD">${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}日</option>`).join('')}</select>
      <input class="input" id="mdN" placeholder="なまえ（例：はじめて会った日）" maxlength="30" style="flex:1;min-width:160px"></div>
    <div class="row" style="justify-content:space-between;margin-top:10px"><button class="btn soft small" id="mdBack">← うらないへ</button><button class="btn" id="mdAdd">追加</button></div>`, c => {
    c.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { S.myDays = S.myDays.filter(x => x.id !== b.dataset.del); save(); openMyDays(); });
    c.querySelector('#mdAdd').onclick = () => {
      const n = c.querySelector('#mdN').value.trim(); if (!n) { c.querySelector('#mdN').focus(); return; }
      S.myDays = S.myDays || []; S.myDays.push({ id: uid(), m: +c.querySelector('#mdM').value, d: +c.querySelector('#mdD').value, name: n }); save(); sfx('sparkle'); openMyDays();
    };
    c.querySelector('#mdBack').onclick = openFortune;
  });
}
})();
