// ===== 妖精合成研究所（パワーアップ版） =====
(function(){
const $ = (s, r = document) => r.querySelector(s);
const sub2 = s => s.replace(/(\d)/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]);
const MAX = 10;
let flask = [], conds = new Set(), busy = false, tipT = 0, tipI = 0, labTab = 'mix';

// はかせ（研究所の案内役）
const HAKASE = { id:'hakase', name:'ぽぽはかせ', fam:'mystery', shape:'round', c1:'#e6dcff', c2:'#fbf8ff', c3:'#a993ff', acc:'hakase', eyes:'big', fact:{ line:'' } };
const TIPS = [
  '原子のいちばん外側の電子が、手をつなぐカギなんじゃ。',
  '同じ炭素でも、ならび方でダイヤモンドにも黒鉛にもなるぞい。',
  '熱・圧力・火花・光・水。条件を変えると、できるものが変わることもあるんじゃ。',
  'ヘリウムはだれとも手をつながん、マイペースな子じゃよ。',
  '金属の原子は電子をわたしやすく、塩素は電子をもらいやすいんじゃ。',
  '研究メモの分子をタップすると、材料をそろえてあげるぞい。',
  'たねの「i」をおすと、電子のならび方が見られるんじゃ。',
  '妖精はファンタジー。でも分子の形や性質は、本物の科学じゃよ。',
];
const RANKS = [[0,'見習い研究員'],[3,'研究員'],[7,'はかせ'],[12,'大はかせ'],[17,'しぽぽ大博士'],[23,'元素マスター']];
const found = () => RECIPES.filter(r => S.dex[r.out]).length;
const rank = () => RANKS.filter(([n]) => found() >= n).pop()[1];

// パワーアップ記念：新しい元素のたねをプレゼント（1回だけ）
if (!S.labV3) { addSeeds({ Li: 1, K: 1, Cu: 2, Si: 1, P: 1, O: 3, H: 2 }); S.labV3 = true; S.labGift2 = true; save(); }
if (!S.labV2) { addSeeds({ He: 1, S: 1, Ca: 1, Fe: 2, Mg: 1, O: 3, H: 2 }); S.labV2 = true; S.labGift = true; save(); }

function say(t, mood){
  const b = $('#hkBubble'), f = $('#hkFace'); if (!b) return;
  b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  if (f) { f.innerHTML = fairySVG(HAKASE, { mood: mood || 'normal' }); f.classList.remove('hop'); void f.offsetWidth; f.classList.add('hop'); }
}
function counts(arr){ return arr.reduce((o, s) => (o[s] = (o[s]||0) + 1, o), {}); }
function formulaOf(arr){
  const c = counts(arr); const order = ['C','H','He','Li','N','O','Na','Mg','Si','P','S','Cl','K','Ca','Fe','Cu'];
  return order.filter(k => c[k]).map(k => k + (c[k] > 1 ? sub2(String(c[k])) : '')).join('');
}
const avail = k => (S.seeds[k]||0) - flask.filter(x => x === k).length;

window.renderFusion = function(){
  const p = $('#fusionPanel');
  clearInterval(tipT);
  if (labTab === 'flame') return renderFlame();
  if (labTab === 'table') return renderTable();
  p.innerHTML = `
${headHTML()}
    <div class="lab-top">
      <div>
        <div class="flask" id="flask"><svg class="bond-svg" id="bondSvg" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>
          <div class="formula" id="fFormula"></div><div class="bond-label" id="bondLabel"></div><div class="flash" id="fFlash"></div>
          ${flask.length ? '' : '<div class="ph">下のたねをタップして<br>フラスコに入れてね</div>'}</div>
        <div class="conds" style="margin-top:10px">${Object.entries(COND).map(([k,n]) => `<button class="cond ${conds.has(k)?'on':''}" data-cond="${k}">${n}</button>`).join('')}</div>
        <div class="row" style="justify-content:center;margin-top:12px"><button class="btn soft small" id="fClear">もどす</button><button class="btn big" id="fGo" ${flask.length<1?'disabled':''}>むすぶ！</button></div>
      </div>
      <div>
        <h3 style="margin-top:0;display:flex;justify-content:space-between;align-items:center">元素のたね <button class="btn soft small" onclick="go('shop')">✨ たねを買う</button></h3>
        <div class="atoms">${Object.keys(ELEMENTS).map(k => `<button class="atom-btn ${avail(k)<=0?'empty':''}" data-atom="${k}">${atomSVG(k)}<span class="cnt">×${avail(k)}</span><span class="nm">${ELEMENTS[k].name}</span><span class="info" data-info="${k}">i</span></button>`).join('')}</div>
        <div class="note">🧪 ゲームでは「たね1こ＝原子1こ」として遊びます。本当の反応では、ものすごい数の原子が一度に動いています。<br>🧚 妖精はファンタジー。でも、分子の形・結びつき方・性質は本物の科学です。</div>
      </div>
    </div>
    <h3>研究メモ <span style="font-weight:500;font-size:11px">（見つけた分子をタップすると、材料をそろえるよ）</span></h3>
    <div class="recipe-list">${RECIPES.map(r => { const sp = SPECIES_BY_ID[r.out]; const got = S.dex[r.out];
      return got ? `<button class="recipe" data-recipe="${r.id}"><div class="pic">${fairySVG(sp)}</div><div><b>${esc(sp.formula)}</b><br><span class="mat">${Object.entries(r.need).map(([k,v])=>k+'×'+v).join(' + ')}${r.cond.length?' ・'+r.cond.map(c=>COND[c].split(' ')[0]).join(''):''}</span></div></button>`
        : `<div class="recipe unk"><div class="pic">${fairySVG(sp,{silhouette:true})}</div><div>？？？<br><span style="font-size:11px">${esc(r.hint)}</span></div></div>`; }).join('')}</div>`;
  drawFlask();
  // はかせのことば
  bindHead();
  if (S.labGift2) { say('研究所がまたパワーアップしたぞい！ 新しい元素と、炎色反応・周期表・クイズができたんじゃ。たねもプレゼントじゃ！', 'happy'); S.labGift2 = false; S.labGift = false; save(); }
  else if (S.labGift) { say('研究所がパワーアップしたぞい！ 新しい元素のたねを、ちょっぴりプレゼントじゃ。', 'happy'); S.labGift = false; save(); }
  else say(TIPS[tipI++ % TIPS.length]);
  tipT = setInterval(() => { if (!busy && $('#fusion').classList.contains('active')) say(TIPS[tipI++ % TIPS.length]); }, 12000);
  $('#hkFace').onclick = () => { sfx('po'); say(TIPS[tipI++ % TIPS.length], 'happy'); };

  p.querySelectorAll('[data-atom]').forEach(b => b.onclick = e => {
    if (e.target.closest('[data-info]')) return atomInfo(e.target.closest('[data-info]').dataset.info);
    const k = b.dataset.atom; if (busy) return;
    if (avail(k) <= 0) { say(`${ELEMENTS[k].name}のたねがないみたいじゃ。タスクやおみせで手に入るぞい。`); return; }
    if (flask.length >= MAX) { say('フラスコはもういっぱいじゃ！'); return; }
    flask.push(k); sfx('po');
    renderFusion();
    say(k === 'He' ? 'ヘリウムじゃな。この子はだれとも手をつながんのじゃ。' : `${ELEMENTS[k].name}じゃな。手（結合）は ${ELEMENTS[k].hands}。`);
  });
  p.querySelectorAll('[data-cond]').forEach(b => b.onclick = () => { const k = b.dataset.cond; conds.has(k) ? conds.delete(k) : conds.add(k); sfx('tap'); b.classList.toggle('on'); });
  p.querySelectorAll('[data-recipe]').forEach(b => b.onclick = () => fillRecipe(RECIPES.find(r => r.id === b.dataset.recipe)));
  $('#fClear').onclick = () => { if (busy) return; flask = []; renderFusion(); };
  $('#fGo').onclick = doFuse;
};

// ---------- 共通：はかせ・タブ・クイズのボタン ----------
function headHTML(){
  const qd = S.quiz && S.quiz.date === todayStr();
  return `<div class="lab-head">
      <div class="hk-face" id="hkFace">${fairySVG(HAKASE)}</div>
      <div class="hk-bubble" id="hkBubble"></div>
      <div class="lab-rank"><small>研究ランク</small><b>${rank()}</b><small>発見した分子：${found()}</small></div>
    </div>
    <div class="lab-nav"><div class="seg">${[['mix','⚗️ 合成'],['flame','🔥 炎色反応'],['table','📋 周期表']].map(([k,n]) => `<button data-lt="${k}" class="${labTab===k?'on':''}">${n}</button>`).join('')}</div>
      <button class="quiz-btn ${qd ? 'done' : 'new'}" id="quizBtn">❓ きょうのクイズ${qd ? (S.quiz.ok ? ' ⭕' : ' ✓') : ''}</button></div>`;
}
function bindHead(){
  document.querySelectorAll('#fusionPanel [data-lt]').forEach(b => b.onclick = () => { if (busy) return; labTab = b.dataset.lt; sfx('tap'); renderFusion(); });
  $('#quizBtn').onclick = openQuiz;
  $('#hkFace').onclick = () => { sfx('po'); say(TIPS[tipI++ % TIPS.length], 'happy'); };
}

// ---------- 炎色反応ラボ ----------
const FLAME_EXTRA = {
  Li: '花火の赤い色にも使われるんじゃ。',
  Na: '夜の道路やトンネルのオレンジっぽい照明「ナトリウムランプ」も、この色じゃよ。',
  K: 'うすい紫は見えにくいので、青いガラスごしに観察することもあるんじゃ。',
  Ca: '花火のオレンジ色にも使われるぞい。',
  Cu: '花火の青や緑の色に使われるんじゃ。',
};
const NO_FLAME = {
  Mg: 'マグネシウムそのものに火がつくと、まぶしい白い光で燃えるぞい。でもそれは炎色反応とはちがうんじゃ。',
  Fe: '鉄のこまかい粉を火に入れると、パチパチと火花が出るぞい。',
  H: '水素は燃えると、ほとんど見えないうすい青の炎になるんじゃ。',
};
function renderFlame(){
  const p = $('#fusionPanel');
  const seen = S.flameSeen || {};
  const flames = Object.entries(ELEMENTS).filter(([, e]) => e.flame);
  p.innerHTML = `${headHTML()}
    <div class="flame-lab">
      <div class="burner-scene" id="burner">
        <div class="flame" id="flame"><div class="f-outer"></div><div class="f-inner"></div></div>
        <svg class="burner" viewBox="0 0 120 120"><rect x="44" y="30" width="32" height="70" rx="6" fill="#c9cfe0" stroke="#fff" stroke-width="2"/><rect x="40" y="26" width="40" height="10" rx="4" fill="#b3bbd1"/><ellipse cx="60" cy="104" rx="46" ry="10" fill="#9aa3bd"/><rect x="72" y="60" width="26" height="8" rx="4" fill="#b3bbd1"/></svg>
        <div class="flame-label" id="flameLabel">たねをえらんで、火に入れてみよう</div>
      </div>
      <div class="atoms">${Object.keys(ELEMENTS).map(k => `<button class="atom-btn" data-fl="${k}">${atomSVG(k)}<span class="nm">${ELEMENTS[k].name}</span>${seen[k] ? `<i class="fl-dot" style="background:${ELEMENTS[k].flame[1]}"></i>` : ''}</button>`).join('')}</div>
      <h3>炎の色ノート（${flames.filter(([k]) => seen[k]).length} / ${flames.length}）</h3>
      <div class="flame-note">${flames.map(([k, e]) => seen[k] ? `<div><i style="background:${e.flame[1]}"></i><b>${k}</b> ${e.name}<br><small>${e.flame[0]}</small></div>` : `<div class="unk"><i></i><b>？</b><br><small>まだ見ていない色</small></div>`).join('')}</div>
      <div class="note">🔥 炎色反応：ある元素を炎に入れると、その元素だけの色に光ります。花火のいろいろな色も、このしくみです。<br>🧪 本当の実験では、その元素をふくむ物質（塩化ナトリウムなど）を使います。火を使う実験は、かならず大人といっしょにね。</div>
    </div>`;
  bindHead();
  say('炎色反応の実験じゃ！ たねを火に入れると、元素によって炎の色が変わるんじゃよ。');
  p.querySelectorAll('[data-fl]').forEach(b => b.onclick = () => testFlame(b.dataset.fl));
}
function testFlame(k){
  const e = ELEMENTS[k], fl = $('#flame'), lab = $('#flameLabel');
  fl.classList.remove('burst'); void fl.offsetWidth; fl.classList.add('burst');
  sfx('po');
  if (e.flame) {
    fl.style.setProperty('--fc', e.flame[1]);
    lab.innerHTML = `<b>${k}</b> ${e.name} → <span style="color:${e.flame[1]}">●</span> ${e.flame[0]}`;
    const first = !(S.flameSeen || {})[k];
    S.flameSeen = Object.assign({}, S.flameSeen, { [k]: 1 }); save();
    say(`${e.name}の炎は「${e.flame[0]}」じゃ！ ${FLAME_EXTRA[k] || ''}`, 'happy');
    if (first) {
      sfx('sparkle');
      const all = Object.keys(ELEMENTS).filter(x => ELEMENTS[x].flame);
      if (all.every(x => S.flameSeen[x]) && !S.flameDone) {
        S.flameDone = true; save(); addPoints(50, '炎の色ノートをぜんぶ見つけた');
        setTimeout(() => say('炎の色をぜんぶ見つけたのう！ すばらしい研究者じゃ。ごほうびに50ptじゃ！', 'happy'), 2600);
      }
      setTimeout(() => { const y = $('#fusionPanel').scrollTop; renderFlame(); $('#fusionPanel').scrollTop = y; testFlameShow(k); }, 1800);
    }
  } else {
    fl.style.setProperty('--fc', '#7fb2ff');
    lab.innerHTML = `<b>${k}</b> ${e.name} → 色はほとんど変わらない`;
    say(`${e.name}では、炎の色はほとんど変わらんのう。${NO_FLAME[k] || '炎色反応で色が出るのは、一部の元素だけなんじゃ。'}`);
  }
}
function testFlameShow(k){ const fl = $('#flame'); if (!fl) return; fl.style.setProperty('--fc', ELEMENTS[k].flame[1]); $('#flameLabel').innerHTML = `<b>${k}</b> ${ELEMENTS[k].name} → <span style="color:${ELEMENTS[k].flame[1]}">●</span> ${ELEMENTS[k].flame[0]}`; }

// ---------- 周期表ずかん（1〜36番） ----------
const PT = '1H水素11 2Heヘリウム118 3Liリチウム21 4Beベリリウム22 5Bホウ素213 6C炭素214 7N窒素215 8O酸素216 9Fフッ素217 10Neネオン218 11Naナトリウム31 12Mgマグネシウム32 13Alアルミニウム313 14Siケイ素314 15Pリン315 16S硫黄316 17Cl塩素317 18Arアルゴン318 19Kカリウム41 20Caカルシウム42 21Scスカンジウム43 22Tiチタン44 23Vバナジウム45 24Crクロム46 25Mnマンガン47 26Fe鉄48 27Coコバルト49 28Niニッケル410 29Cu銅411 30Zn亜鉛412 31Gaガリウム413 32Geゲルマニウム414 33Asヒ素415 34Seセレン416 35Br臭素417 36Krクリプトン418'
  .split(' ').map(t => { const m = t.match(/^(\d+)([A-Z][a-z]?)(\D+?)(\d)(\d+)$/); return { n: +m[1], k: m[2], name: m[3], per: +m[4], grp: +m[5] }; });
function renderTable(){
  const p = $('#fusionPanel');
  const inLab = PT.filter(e => ELEMENTS[e.k]).length;
  const owned = k => (S.seeds[k] || 0) > 0;
  p.innerHTML = `${headHTML()}
    <p class="sub" style="margin:6px 0">原子番号1〜36の周期表です。色のついた元素は、研究所で使える元素（${inLab}こ）。★はたねを持っている元素です。タップしてみてね。</p>
    <div class="pt-wrap"><div class="pt">${PT.map(e => {
      const lab = ELEMENTS[e.k];
      return `<button class="pt-cell ${lab ? 'lab' : ''} ${lab && owned(e.k) ? 'own' : ''}" data-pt="${e.n}" style="grid-column:${e.grp};grid-row:${e.per};${lab ? `--c:${lab.color}` : ''}"><small>${e.n}</small><b>${e.k}</b>${lab && owned(e.k) ? '<i>★</i>' : ''}</button>`; }).join('')}
      <div class="pt-label" style="grid-column:3 / 13;grid-row:1 / 3">周期表は、元素を原子番号の順に、性質がにたものが縦にならぶように整理した表じゃ。<br>1869年にメンデレーエフが発表したんじゃよ。</div></div></div>
    <div class="note">縦の列を「族」、横の行を「周期」といいます。同じ列の元素は、いちばん外側の電子の数がにていて、性質もにています（たとえば、いちばん右の列はヘリウムやネオンなどの「貴ガス」）。</div>`;
  bindHead();
  say('周期表じゃ！ 同じ縦の列の元素は、性質がにているんじゃよ。');
  p.querySelectorAll('[data-pt]').forEach(b => b.onclick = () => {
    const e = PT.find(x => x.n === +b.dataset.pt); sfx('po');
    if (ELEMENTS[e.k]) return atomInfo(e.k);
    openModal(`<h2>${e.k}　${e.name}</h2><div class="sub" style="margin:6px 0 0">原子番号 ${e.n}（第${e.per}周期・${e.grp}族）</div><p class="sub" style="margin-top:10px">この元素は、まだ研究所にはないよ。これからやってくるかも。</p>`);
  });
}

// ---------- はかせのクイズ（1日1問） ----------
const QUIZ = [
  ['水の分子は、何の原子でできている？', ['水素と酸素','水素と炭素','酸素と窒素'], '水（H₂O）は、水素原子2こと酸素原子1こでできています。'],
  ['空気の中で、いちばん多い気体は？', ['窒素','酸素','二酸化炭素'], '空気の約78％は窒素、約21％が酸素です。'],
  ['ダイヤモンドと同じ元素でできているのは？', ['えんぴつの芯（黒鉛）','ガラス','食塩'], 'どちらも炭素だけでできています。原子のならび方がちがうだけで、性質が大きく変わります。'],
  ['食塩（塩化ナトリウム）の化学式は？', ['NaCl','NaOH','KCl'], 'ナトリウム（Na）と塩素（Cl）が結びついたイオン結晶です。'],
  ['ヘリウムの風船が空に浮かぶのは、なぜ？', ['ヘリウムが空気より軽いから','ヘリウムが電気を持っているから','風船がうすいから'], 'ヘリウムは空気よりずっと軽い気体なので、風船ごと浮かびます。'],
  ['炎色反応で、炎が「きいろ」になる元素は？', ['ナトリウム','銅','カリウム'], 'ナトリウムは黄色。銅は青緑、カリウムはうすい紫です。'],
  ['炎色反応で、炎が「青緑」になる元素は？', ['銅','リチウム','カルシウム'], '銅は青緑。リチウムは赤、カルシウムはオレンジです。'],
  ['ドライアイスは、何が固体になったもの？', ['二酸化炭素','水','酸素'], 'ドライアイスは二酸化炭素の固体。とけずに、そのまま気体になります。'],
  ['原子番号1番の元素は？', ['水素','ヘリウム','炭素'], '水素はいちばん小さくて軽い原子です。'],
  ['炭素の原子が出せる手（結合）は何本？', ['4本','2本','1本'], '炭素は手を4本出せるので、いろいろな形の分子をつくれます。'],
  ['鉄がさびるのに必要なのは、酸素と何？', ['水','砂','塩素'], '鉄は酸素と水があると、ゆっくりさびていきます。'],
  ['オゾン（O₃）は、酸素原子がいくつ？', ['3つ','2つ','1つ'], 'O₃のように、右下の小さな数字は原子の数をあらわします。'],
  ['温泉の「ゆでたまごのようなにおい」のもとは？', ['硫化水素','二酸化炭素','酸素'], '硫化水素のにおいです。硫黄そのものには、ほとんどにおいがありません。'],
  ['貝がらの主な成分は？', ['炭酸カルシウム','二酸化ケイ素','塩化ナトリウム'], '貝がらや卵のから、大理石も、主な成分は炭酸カルシウムです。'],
  ['ふつうの気圧で、水がふっとうするのは何℃？', ['100℃','50℃','0℃'], '1気圧では100℃でふっとうします。高い山の上では、もっと低い温度でふっとうします。'],
  ['氷が水にうくのは、なぜ？', ['氷のほうが水より軽い（すきまが多い）から','氷が空気を持っているから','水が氷を押し上げる力が強すぎるから'], '水は氷になるとき、すきまの多いならび方になって体積がふえ、同じ体積あたりで軽くなります。'],
  ['植物が光合成で出す気体は？', ['酸素','窒素','水素'], '植物は光と水と二酸化炭素から糖をつくり、酸素を出します。'],
  ['胃液にふくまれている酸は？', ['塩酸','酢酸','炭酸'], '胃液には塩酸がふくまれていて、食べものの消化を助けています。'],
  ['周期表を発表した科学者は？', ['メンデレーエフ','エジソン','ニュートン'], '1869年、ロシアのメンデレーエフが元素を整理して周期表を発表しました。'],
  ['水晶の主な成分は？', ['二酸化ケイ素','炭酸カルシウム','酸化鉄'], '水晶も、砂の多くも、ガラスも、主な成分は二酸化ケイ素です。'],
  ['10円玉の主な材料の金属は？', ['銅','鉄','アルミニウム'], '10円玉は、銅に少しだけ亜鉛やすずをまぜた青銅でできています。'],
  ['原子のまん中にあるものは？', ['原子核','電子','分子'], '原子のまん中には原子核があり、そのまわりを電子がとりまいています。'],
  ['この中で、電気を通すのは？', ['黒鉛','ダイヤモンド','ガラス'], '黒鉛は電気を通します。同じ炭素のダイヤモンドは、電気をほとんど通しません。'],
  ['いちばん軽い元素は？', ['水素','ヘリウム','リチウム'], '水素がいちばん軽い元素です。'],
  ['この中で、酸性なのは？', ['レモン汁','せっけん水','重曹水'], 'レモン汁は酸性。せっけん水や重曹水はアルカリ性です。'],
  ['重曹を熱すると出てくる気体は？', ['二酸化炭素','酸素','水素'], '重曹を熱すると二酸化炭素が出て、ホットケーキなどがふくらみます。'],
  ['花火のいろいろな色は、何のしくみ？', ['炎色反応','電気の光','絵の具'], '元素によって炎の色が変わる「炎色反応」を使っています。'],
  ['都市ガス（天然ガス）の主な成分は？', ['メタン','アンモニア','オゾン'], 'メタンが主な成分です。メタン自体にはにおいがありません。'],
  ['アンモニアの大きな使いみちは？', ['畑の肥料','ガラスの材料','花火の色'], '空気中の窒素からアンモニアをつくり、肥料にしています。'],
  ['この中で、金属ではない元素は？', ['硫黄','鉄','銅'], '硫黄は金属ではありません（非金属）。黄色い固体です。'],
  ['ふつうの温度で液体の金属は？', ['水銀','鉄','金'], '水銀は、ふつうの温度で液体の、めずらしい金属です。'],
  ['骨や歯に多くふくまれる元素は？', ['カルシウム','ナトリウム','ヘリウム'], '骨や歯には、カルシウムやリンが多くふくまれています。'],
  ['重曹にお酢をかけると出てくるあわは？', ['二酸化炭素','酸素','水素'], '重曹は酸と反応して、二酸化炭素のあわを出します。'],
  ['原子番号は、原子の何の数？', ['陽子の数','中性子の数','分子の数'], '原子番号は、原子核の中の陽子の数です。ふつうの原子では電子の数と同じです。'],
  ['「貴ガス」の仲間は？', ['ヘリウム','水素','酸素'], 'ヘリウムやネオンなどの貴ガスは、ほかの元素とほとんど結びつきません。'],
  ['マグネシウムを燃やすと、どんな光が出る？', ['まぶしい白い光','うすい青い光','光は出ない'], 'マグネシウムは、まぶしい白い光を出して燃えます。'],
  ['水素が燃えると、何ができる？', ['水','二酸化炭素','塩'], '水素が酸素と結びつくと、水ができます。'],
  ['炭酸水のしゅわしゅわのあわは？', ['二酸化炭素','酸素','窒素'], '炭酸水には二酸化炭素がとけていて、それがあわになって出てきます。'],
  ['銅を空気中で熱すると、何色になる？', ['黒','白','青'], '銅は酸素と結びついて、黒い酸化銅になります。'],
  ['硫酸銅の結晶が青いのは、何をふくんでいるから？', ['水','塩','空気'], '水をふくむと青い結晶に、水がぬけると白い粉になります。'],
];
function dayHash(salt){ const d = new Date(); const key = `${salt}:${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}:${S.created || 0}`; let h = 2166136261; for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; }
function openQuiz(){
  const today = todayStr();
  const qi = dayHash('quiz') % QUIZ.length, [q, choices, ex] = QUIZ[qi];
  const order = [0, 1, 2].sort((a, b) => ((dayHash('qo' + a) % 97) - (dayHash('qo' + b) % 97)));
  const done = S.quiz && S.quiz.date === today;
  openModal(`<div class="quiz">
    <div class="quiz-head"><div class="quiz-hk">${fairySVG(HAKASE, { mood: 'happy' })}</div><div><small>ぽぽはかせの きょうのクイズ</small><h2>${esc(q)}</h2></div></div>
    <div class="quiz-ch">${order.map(i => `<button class="btn soft" data-qa="${i}" ${done ? 'disabled' : ''}>${esc(choices[i])}</button>`).join('')}</div>
    <div id="quizOut">${done ? quizResult(S.quiz.ok, choices[0], ex, true) : '<p class="sub" style="text-align:center;margin:8px 0 0">正解すると、元素のたねをプレゼント！ まちがえても、なにもへらないよ。</p>'}</div>
  </div>`, c => {
    c.querySelectorAll('[data-qa]').forEach(b => b.onclick = () => {
      const ok = +b.dataset.qa === 0;
      c.querySelectorAll('[data-qa]').forEach(x => { x.disabled = true; if (+x.dataset.qa === 0) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      S.quiz = { date: today, ok, qi }; S.quizRight = (S.quizRight || 0) + (ok ? 1 : 0); save();
      let gift = '';
      if (ok) { const keys = Object.keys(ELEMENTS); const k = keys[dayHash('qs') % keys.length]; addSeeds({ [k]: 1 }); addPoints(5, 'はかせのクイズ'); gift = k; sfx('yay'); } else sfx('soft');
      c.querySelector('#quizOut').innerHTML = quizResult(ok, choices[0], ex, false, gift);
      const qb = $('#quizBtn'); if (qb) { qb.className = 'quiz-btn done'; qb.textContent = '❓ きょうのクイズ' + (ok ? ' ⭕' : ' ✓'); }
    });
  });
}
function quizResult(ok, answer, ex, past, gift){
  return `<div class="quiz-res ${ok ? 'ok' : 'ng'}"><b>${ok ? '⭕ せいかい！' : '🤔 おしい！'}</b> こたえは「${esc(answer)}」<div>${esc(ex)}</div>
    ${gift ? `<div class="seed-gain" style="margin-top:6px">ごほうび：${atomSVG(gift)} ${ELEMENTS[gift].name}のたね ＋5pt</div>` : ''}
    <small>${past ? 'きょうのクイズはおしまい。' : ''}あしたは、べつの問題が出るよ。（これまでの正解：${S.quizRight || 0}問）</small></div>`;
}

function fillRecipe(r){
  if (busy) return;
  const lack = Object.entries(r.need).filter(([k, v]) => (S.seeds[k]||0) < v);
  if (lack.length) { say(`材料が足りないぞい：${lack.map(([k,v]) => `${k}があと${v - (S.seeds[k]||0)}こ`).join('、')}`); return; }
  flask = []; Object.entries(r.need).forEach(([k, v]) => { for (let i = 0; i < v; i++) flask.push(k); });
  conds = new Set(r.cond); sfx('sparkle');
  renderFusion(); say(`${SPECIES_BY_ID[r.out].formula} の材料をそろえたぞい。「むすぶ！」をおしてみるのじゃ。`, 'happy');
}

function slots(n){
  const pts = [];
  if (n === 1) return [[50, 50]];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI/2; pts.push([50 + Math.cos(a) * 26, 50 + Math.sin(a) * 30]); }
  return pts;
}
function drawFlask(){
  const fl = $('#flask'); if (!fl) return;
  fl.querySelectorAll('.in-atom').forEach(x => x.remove());
  $('#fFormula').textContent = flask.length ? formulaOf(flask) + ' ?' : '';
  fl.classList.toggle('many', flask.length > 6);
  slots(flask.length).forEach(([x, y], i) => {
    const d = document.createElement('div'); d.className = 'in-atom'; d.style.left = x + '%'; d.style.top = y + '%';
    d.style.animationDelay = (-i * .3) + 's'; d.dataset.sym = flask[i];
    d.innerHTML = atomSVG(flask[i]); d.title = 'タップでもどす';
    d.onclick = () => { if (busy) return; flask.splice(i, 1); sfx('soft'); renderFusion(); };
    fl.appendChild(d);
  });
}

// 原子の図鑑（電子のならび方）
function bohr(k){
  const e = ELEMENTS[k], sh = e.shell, R0 = 16, step = 13, W = 70 + sh.length * step * 2;
  const c = W / 2;
  let s = `<svg viewBox="0 0 ${W} ${W}" class="bohr">`;
  sh.forEach((n, i) => {
    const r = R0 + (i + 1) * step;
    s += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#c9b6ff" stroke-width="1.2" stroke-dasharray="3 3"/>`;
    s += `<g class="orbit-spin" style="animation-duration:${6 + i * 4}s;transform-origin:${c}px ${c}px">`;
    for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; s += `<circle cx="${(c + Math.cos(a) * r).toFixed(1)}" cy="${(c + Math.sin(a) * r).toFixed(1)}" r="3.4" fill="${i === sh.length - 1 ? '#ff8fb6' : '#8ab8ff'}"/>`; }
    s += '</g>';
  });
  s += `<circle cx="${c}" cy="${c}" r="${R0}" fill="${e.color}" stroke="#fff" stroke-width="2"/><text x="${c}" y="${c + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="#4a4166">${k}</text></svg>`;
  return s;
}
function atomInfo(k){
  const e = ELEMENTS[k];
  openModal(`<div style="display:flex;gap:14px;align-items:center"><div style="width:70px;height:70px">${atomSVG(k)}</div><div><h2>${k}　${e.name}</h2><div class="sub" style="margin:0">原子番号 ${e.num}（電子 ${e.num}こ）</div></div></div>
    ${e.flame ? `<div class="flame-line"><i style="background:${e.flame[1]}"></i>炎色反応：炎が「${e.flame[0]}」になる</div>` : ''}
    <div class="bohr-wrap">${bohr(k)}<div class="sub" style="margin:0">電子のならび方：${e.shell.join(' - ')}<br><span style="color:#ff6fa6">●</span> いちばん外側の電子　<span style="color:#6aa0ff">●</span> 内側の電子</div></div>
    <dl class="kv"><dt>結びつき</dt><dd>${e.hands}</dd><dt>ひみつ</dt><dd>${e.note}</dd></dl>
    <div class="note">電子は、原子のまわりの「からの道」に入っています。いちばん外側の電子の数で、ほかの原子とどう結びつくかが決まります。（図はわかりやすくした模型です）</div>`);
}

function matchRecipe(){
  const c = counts(flask);
  const same = r => { const ks = new Set([...Object.keys(r.need), ...Object.keys(c)]); for (const k of ks) if ((r.need[k]||0) !== (c[k]||0)) return false; return true; };
  const cands = RECIPES.filter(same);
  if (!cands.length) return { none: true };
  const ok = cands.filter(r => r.cond.every(x => conds.has(x))).sort((a, b) => b.cond.length - a.cond.length);
  if (ok.length) return { r: ok[0] };
  return { needCond: cands[0] };
}

// 結合のアニメーション：原子が分子の形にならび、手（結合）がのびる
function bondAnim(r){
  const fl = $('#flask'), svg = $('#bondSvg');
  const els = [...fl.querySelectorAll('.in-atom')], used = new Set(), pos = [];
  r.layout.forEach(([sym, x, y], li) => {
    const el = els.find((e, i) => !used.has(i) && e.dataset.sym === sym && (used.add(i), true));
    if (el) { el.style.left = x + '%'; el.style.top = y + '%'; el.style.animation = 'none'; }
    pos[li] = [x, y];
  });
  let lines = '';
  r.bonds.forEach(([a, b, n], i) => {
    const [x1, y1] = pos[a], [x2, y2] = pos[b];
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ox = -dy / L * 1.6, oy = dx / L * 1.6;
    const d = `style="animation-delay:${0.15 * i}s"`;
    if (n === 'ion') lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="bl ion" ${d}/>`;
    else {
      const offs = n === 1 ? [0] : n === 2 ? [-.5, .5] : [-1, 0, 1];
      offs.forEach(o => lines += `<line x1="${x1 + ox*o}" y1="${y1 + oy*o}" x2="${x2 + ox*o}" y2="${y2 + oy*o}" class="bl" ${d}/>`);
      lines += `<circle r="1.1" class="el"><animateMotion dur="1.2s" repeatCount="indefinite" path="M${x1} ${y1} L${x2} ${y2} L${x1} ${y1}"/></circle>`;
    }
  });
  setTimeout(() => { svg.innerHTML = lines; }, 650);
  setTimeout(() => { const l = $('#bondLabel'); l.textContent = '結合！ ' + r.bond; l.classList.add('on'); sfx('bond'); }, 900);
}

function doFuse(){
  if (busy || !flask.length) return;
  const res = matchRecipe();
  const fl = $('#flask');
  if (flask.length === 1 && !res.r) { say('原子1こでは、ふつうは何も起きんのじゃ。ほかのたねもいれてみよう。'); return; }
  busy = true; fl.classList.add('react');
  const atoms = fl.querySelectorAll('.in-atom');
  atoms.forEach((a, i) => { a.style.left = (50 + (i - (atoms.length-1)/2) * 6) + '%'; a.style.top = '50%'; });
  sfx('bond'); say('むむむ……反応するかの……？');
  setTimeout(() => {
    fl.classList.remove('react');
    if (res.r) {
      const r = res.r, sp = SPECIES_BY_ID[r.out];
      bondAnim(r);
      say(`おおっ！ ${r.bond}じゃ！`, 'happy');
      setTimeout(() => { $('#fFlash').classList.add('on'); sfx('sparkle'); }, 1700);
      setTimeout(() => {
        for (const k in r.need) S.seeds[k] -= r.need[k];
        const { isNew } = addFairy(sp.id, '合成研究所で発見');
        S.dex[sp.id].fusions.push({ at: Date.now(), from: formulaOf(flask), cond: [...conds] });
        save(); renderSeedBar();
        const before = rank(); flask = []; busy = false;
        const extra = `<div class="mol-card"><b>${esc(sp.formula)}</b>　<span>${esc(sp.kind)}</span><br>むすびつき：${esc(r.bond)}${r.energy ? `<br>エネルギー：${esc(r.energy)}` : ''}</div>`;
        playBirth({ sp, isNew, extra, onDone: () => { renderFusion(); renderHomeFairies(); if (rank() !== before) say(`ランクアップじゃ！ きみは今日から「${rank()}」じゃ！`, 'happy'); else say(isNew ? '大発見じゃ！ 研究メモに書いておいたぞい。' : 'また会えたのう。', 'happy'); } });
      }, 2500);
    } else {
      const sl = slots(atoms.length);
      atoms.forEach((a, i) => { a.style.left = sl[i][0] + '%'; a.style.top = sl[i][1] + '%'; });
      sfx('soft'); busy = false;
      if (res.needCond) say(res.needCond.condMsg || 'この組み合わせには、なにか「きっかけ」が必要みたいじゃ。');
      else if (flask.includes('He')) say('ヘリウムは、だれとも手をつながんのじゃ。ヘリウムだけで「むすぶ！」をおしてみるかの？');
      else say('ふむ……この組み合わせは、まだ研究中じゃ。たねはそのまま残しておいたぞい。研究メモのヒントも見てみるのじゃ。');
    }
  }, 1100);
}
})();
