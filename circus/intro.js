/* オープニングの映像（約1分）。初めて開いた時に1回だけ流れ、題名の画面からいつでも見直せる。
   暗い会場を立体で組み、1台のカメラが止まらずに進む。画面は一度も切り替わらず、文も出ない。
   カードの絵から切り抜いた人形（tools/make_intro_parts.py）は、コマ撮りのように1秒12コマで動く。
   照明の当たった人形だけが芸をし、光が去ると、糸のゆるんだ人形にもどる。
   時刻はすべてミリ秒で、曲（bgm_intro.m4a）の区切りとそろえてある。ルールや進行には触れない。 */
(function () {
  const VER = ((document.currentScript && document.currentScript.src.match(/\?v=\d+/)) || [''])[0]; // 曲を作り直した時、古い曲が残らないように
  const IMG = 'circus/img/', KEY = 'cc_opening', FPS = 12, LENGTH = 59000;
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const play = (n, v) => window.CircusAudio && window.CircusAudio.play(n, v);

  /* ---------- 部品。長さの1は、画面の幅の約1/100（--u）。会場の床が y=0、舞台のまんなかが原点、奥が -z ---------- */
  const P = 110; // 目からこの距離で、長さがそのままの大きさに見える
  const HUB = 60; // 団員は、この点（z）をかこむ弧の上に、こちらを向いて立つ
  let cam, ground, field, dolls, frames, slow, smooth, sounds, rnd;
  const make = (cls, parent) => { const n = document.createElement('div'); n.className = cls; parent.appendChild(n); return n; };
  const v = (n) => `calc(var(--u) * ${+n.toFixed(3)})`;
  // 会場の部品：幅wの板を、置き場所の変形tで立てる。y は床からの高さ
  const board = (cls, w, h, t) => { const n = make(`in-o ${cls}`, cam); Object.assign(n.style, { left: v(-w / 2), width: v(w), bottom: 0, transform: t }); if (h) n.style.height = v(h); return n; };
  const pos = (x, y, z) => `translate3d(${v(x)}, ${v(-y)}, ${v(z)})`;
  const arc = (a, r, x = 0, y = 0, hub = HUB) => `translateZ(${v(hub)}) rotateY(${-a}deg) translate3d(${v(x)}, ${v(-y)}, ${v(-r)})`; // hub から見て右へa度、距離r
  const flat = (cls, w, h, x, z, y = 0) => { const n = make(`in-o ${cls}`, ground); Object.assign(n.style, { left: v(-w / 2), top: v(-h / 2), width: v(w), height: v(h), transformOrigin: '50% 50%', transform: `${pos(x, y, z)} rotateX(90deg)` }); return n; }; // 床に寝かせた板（上が奥）
  /* 会場の大きな板は、小さな絵に焼いてから引きのばす。そのまま置くと、スマホでは描画のメモリーが足りず欠けてしまう。
     dark：0=まっ黒 1=もとの明るさ。more：仕上げに重ねるもの */
  const canvas = (n, w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = 'in-c'; n.appendChild(c); paint(c.getContext('2d'), w, h); return n; };
  const bake = (n, file, w, h, dark, more, tile) => canvas(n, w, h, (g) => { const i = new Image(); i.onload = () => { if (tile) for (let x = 0; x < w; x += h * i.width / i.height) g.drawImage(i, x, 0, h * i.width / i.height, h); else g.drawImage(i, 0, 0, w, h);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(6,4,12,${1 - dark})`; g.fillRect(0, 0, w, h); more && more(g, w, h); }; i.src = IMG + file; });
  const fade = (g, op, x0, y0, x1, y1, stops) => { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => f.addColorStop(o, c)); g.globalCompositeOperation = op; g.fillStyle = f; g.fillRect(0, 0, g.canvas.width, g.canvas.height); };
  const round = (n, stops) => canvas(n, 128, 128, (g) => { const f = g.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, c]) => f.addColorStop(o, c)); g.fillStyle = f; g.fillRect(0, 0, 128, 128); });
  const WARM = [[0, 'rgba(255,204,128,.6)'], [.55, 'rgba(230,160,90,.17)'], [1, 'rgba(230,160,90,0)']];
  // 人形：外側が置き場所、内側が芸の動き
  const doll = (file, t, w, o, strings) => { const out = board('', w, 0, t), n = make('in-d', out); n.out = out; if (o) n.style.transformOrigin = o; if (file) n.innerHTML = `<img src="${IMG}${file}" alt="">`; if (strings) n.insertAdjacentHTML('beforeend', strings.map(([x, y]) => `<i class="in-string" style="left:${x}%;bottom:${y}%"></i>`).join('')); dolls.push(n); return n; };
  const group = (box, t, w, o, strings) => { const n = doll(null, t, w, o, strings); n.box = box; n.style.aspectRatio = `${box[2] - box[0]} / ${box[3] - box[1]}`; return n; }; // カードの絵の座標（1.25倍）のまま重ねる枠
  const part = (g, file, b, o) => { const [x0, y0, x1, y1] = g.box, n = document.createElement('img'); n.className = 'in-p'; n.alt = ''; n.src = IMG + file;
    Object.assign(n.style, { left: `${(b[0] - x0) / (x1 - x0) * 100}%`, top: `${(b[1] - y0) / (y1 - y0) * 100}%`, width: `${(b[2] - b[0]) / (x1 - x0) * 100}%`, transformOrigin: o || '50% 50%' }); g.appendChild(n); return n; };
  const foot = (t, w) => round(flat('', w, w * .3, 0, 0), [[0, 'rgba(3,1,6,.85)'], [.5, 'rgba(3,1,6,.6)'], [1, 'rgba(3,1,6,0)']]).style.transform = `${t} rotateX(90deg)`; // 足元の影
  // 動き。list = [[時刻, 値, 次までの加減], …]。fine = カメラと明かり（コマ撮りにしない）
  const K = (n, prop, list, fine) => {
    const t0 = list[0][0], t1 = list[list.length - 1][0], d = Math.max(1, t1 - t0);
    const a = n.animate(list.map(([t, val, e]) => ({ [prop]: val, offset: (t - t0) / d, easing: e || 'ease-in-out' })), { delay: t0, duration: d, fill: 'both' });
    a.pause(); (fine ? smooth : slow).push(a); return n;
  };
  const U = (x, y, r = 0, s = 1) => `translate(${v(x)}, ${v(-y)}) rotate(${r}deg) scale(${s})`;
  const T = (n, list) => K(n, 'transform', list.map(([t, val, e]) => [t, Array.isArray(val) ? U(...val) : val, e]));
  const show = (n, t0, t1) => { const l = [[t0 - 1, 0, 'step-end'], [t0, 1, 'step-end']]; l.push(t1 ? [t1, 0] : [t0 + 1, 1]); return K(n, 'opacity', l); };
  const S = (t, name, vol) => sounds.push([t, name, vol]);
  const hop = (t0, t1, step, h, r = 2) => { const l = []; for (let t = t0, i = 0; t <= t1; t += step / 2, i++) l.push([t, [0, i % 2 ? h : 0, i % 4 < 2 ? r : -r], i % 2 ? 'ease-in' : 'ease-out']); return l; };
  const bits = (n, t3, t, colors, spread = 40, size = 2) => { for (let i = 0; i < n; i++) { // 切りくず
    const o = board('', size, 0, t3), p = make('in-bit', o), a = rnd() * 6.28, d = spread * (.4 + rnd() * .6), s = t + rnd() * 90; p.style.height = v(size * 1.35); p.style.background = colors[i % colors.length];
    T(p, [[s, [0, 0, 0, .2], 'cubic-bezier(.1,.7,.4,1)'], [s + 420, [Math.cos(a) * d, Math.sin(a) * d + 6, a * 90], 'ease-in'], [s + 1300, [Math.cos(a) * d * 1.3, Math.sin(a) * d - 60, a * 260]]]); show(p, s, s + 1300); } };

  /* 明かり：[始まり, 終わり] のあいだだけ照らされ、あとは影。最後に、カメラが遠ざかるあいだだけ全員がうっすら見える */
  const DIM = .11, lit = (b) => `brightness(${b}) saturate(${(.3 + b * .45).toFixed(2)})`;
  const light = (n, a, b, top = 1) => { const l = [[0, lit(DIM)]]; if (a) l.push([a, lit(DIM), 'step-end'], [a + 60, lit(top * .7), 'step-end'], [a + 130, lit(DIM * 2), 'step-end'], [a + 210, lit(top)], [b, lit(top), 'ease-out'], [b + 420, lit(DIM)]);
    l.push([44700, lit(DIM)], [46000, lit(.4)], [46500, lit(.4)], [46900, lit(.17)], [59000, lit(.17)]); return K(n, 'filter', l); };
  /* 光が去ったあとの人形：くたりと折れ、カメラが去りはじめると起きあがり、見送るように首をかしげる */
  let wake = 0;
  const after = (t, side = 1) => { const w = 44900 + wake++ * 130; S(w, 'hang', .16); return [[t, 'none', 'ease-in'], [t + 330, `rotate(${9 * side}deg) scaleY(.9)`], [t + 520, `rotate(${6 * side}deg) scaleY(.92)`], [w, `rotate(${6 * side}deg) scaleY(.92)`, 'step-end'], [w + 90, `rotate(${-5 * side}deg)`, 'step-end'], [w + 180, 'rotate(2deg)', 'step-end'], [w + 270, 'none'], [47300, 'none', 'ease-in'], [47460, 'rotate(9deg)'], [59000, 'rotate(9deg)']]; };

  function build(host) {
    let seed = 7; rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // 毎回同じ散り方にする
    dolls = []; frames = []; slow = []; smooth = []; sounds = []; wake = 0;
    ground = make('in-cam', make('in-view', host)); cam = make('in-cam', make('in-view', host)); field = make('in-cam', make('in-view', host)); // field は会場の外。 床は別の層。いつも人形の下に描くので、足が床に隠れない

    /* ---------- 会場 ---------- */
    [-104, -52, 0, 52, 104].forEach((a, i) => { const w = bake(board('', 244, 270, arc(a, 246, 0, 0, 10)), 'in_wall.webp', 600, 690, .72).firstChild, l = []; w.style.transformOrigin = '50% 100%'; // 天幕は、息をするようにゆっくりふくらむ
      for (let t = 0, k = 0; t <= 52000; t += 2300, k++) l.push([t, k % 2 ? `scale(${1.05 + (i % 2) * .02}, 1.03)` : 'none']); K(w, 'transform', l, true); });
    bake(flat('', 500, 500, 0, 0, -1), 'in_floor.webp', 1000, 1000, .5, (g) => { const f = g.createRadialGradient(500, 500, 280, 500, 500, 500); f.addColorStop(0, 'rgba(5,3,8,0)'); f.addColorStop(1, 'rgba(5,3,8,1)'); g.fillStyle = f; g.fillRect(0, 0, 1000, 1000); });
    [[166, 0], [184, 13], [202, 26]].forEach(([d, y], k) => { for (let i = -3; i <= 3; i++) bake(board('', 2 * d * Math.tan(17.2 * Math.PI / 180), 23, arc(i * 34, d, 0, y, 10)), 'in_tier.webp', Math.round(465 * (1 + k * .11)), 104, .36 - k * .07, null, true); });
    [[-112, -96], [112, -96], [-138, 66], [138, 66], [-36, 164], [40, 196]].forEach(([x, z]) => bake(board('', 11, 230, pos(x, -1, z)), 'in_pole.webp', 55, 550, z > 100 ? .15 : .4, (g) => fade(g, 'destination-in', 0, 0, 0, 550, [[0, 'rgba(0,0,0,0)'], [.45, '#000']])));
    [[0, 122, -120, 200], [-96, 96, -10, 130], [84, 92, 20, 130]].forEach(([x, y, z, w]) => bake(board('', w, w * .23, pos(x, y, z)), 'in_flags.webp', 500, 115, .36));
    [118, 142, 166, 190].forEach((z) => [-1, 1].forEach((k) => { for (let i = 0; i < 4; i++) { const c = bake(board('', 17, 21.25, `${pos(k * (24 + i * 20), -1, z)} rotateY(${k * -8}deg) rotate(${(rnd() - .5) * 5}deg)`), 'in_chair.webp', 144, 180, .2); if (z === 142 && k < 0 && !i) { c.firstChild.style.transformOrigin = '20% 100%'; K(c.firstChild, 'transform', [[0, 'none'], [2600, 'none'], ...[7, -4, 6, -3, 4, -2, 1].map((a, j) => [3000 + j * 420, `rotate(${a}deg)`]), [6000, 'none']]); } } })); // 通路をはさんだ、からっぽの客席
    [[-50, 0, -130, 190], [60, -4, -50, 160], [-30, -8, 30, 130], [20, -10, 120, 120]].forEach(([x, y, z, w], i) => { const f = board('in-fog', w, w * .42, pos(x, y - 6, z)); K(bake(make('', f), 'fx_fog.webp', 256, 108, .55), 'transform', [[0, U(-10, 0), 'linear'], [LENGTH, U(i % 2 ? -46 : 46, 0)]], true); });

    /* ---------- 明かり：ひとつの照明が、団員から団員へ移っていく ---------- */
    const rideAt = (i) => { const q = (i < 11 ? i / 11 * 200 - 100 : 100 - (i - 11) / 13 * 260) * Math.PI / 180; return [Math.sin(q) * 47, Math.cos(q) * 40 - 6]; }; // 一輪車の通り道
    const SPOT = [[8640, 11200, 0, 148, 1], [11700, 14900, -64, 128, 1.05], [15300, 18500, -30, 128, 1.5], [18900, 22100, 12, 138, 1], [22500, 24500, null], [24900, 28100, 34, 128, 1.6], [28500, 31700, 72, 128, 1.1], [32100, 35300, -30, 160, 1.15], [35700, 37700, 32, 150, 1.15], [38000, 40050, -46, 74, .8]]; // 時刻、角度、距離、大きさ
    const pool = round(flat('', 62, 62, 0, 0, -.6), [[0, 'rgba(216,204,160,.46)'], [.62, 'rgba(200,184,140,.24)'], [.8, 'rgba(200,184,140,0)']]);
    const beam = canvas(board('', 62, 200, ''), 124, 200, (g) => { g.filter = 'blur(3px)'; g.beginPath(); g.moveTo(58, 0); g.lineTo(66, 0); g.lineTo(112, 200); g.lineTo(12, 200); g.fillStyle = '#d6ceaa'; g.fill(); g.filter = 'none'; fade(g, 'destination-in', 0, 0, 124, 0, [[.08, 'rgba(0,0,0,0)'], [.42, '#000'], [.58, '#000'], [.92, 'rgba(0,0,0,0)']]); fade(g, 'destination-in', 0, 0, 0, 200, [[0, 'rgba(0,0,0,.03)'], [1, 'rgba(0,0,0,.2)']]); });
    const move = (y, back) => { const l = [], at = (a, d, s) => `${arc(a, d + back, 0, y)} scale3d(${s}, 1, ${s})`;
      SPOT.forEach(([a, b, q, d, s]) => { if (q !== null) l.push([a - 200, at(q, d, s)], [b, at(q, d, s)]); else for (let i = 0; i <= 22; i += 2) { const [x, z] = rideAt(i); l.push([22300 + i * 100, `translateZ(${v(HUB)}) rotateY(0deg) translate3d(${v(x)}, ${v(-y)}, ${v(z - HUB - back)}) scale3d(.8, 1, .8)`, 'linear']); } }); return l; };
    K(beam, 'transform', move(-1, 9), true); K(pool, 'transform', move(-.6, 0).map(([t, m, e]) => [t, `${m} rotateX(90deg)`, e]), true);
    const on = [[0, 0]]; SPOT.forEach(([a, b]) => on.push([a, 0, 'step-end'], [a + 60, .8, 'step-end'], [a + 130, .15, 'step-end'], [a + 210, 1], [b, 1], [b + 300, 0])); K(beam, 'opacity', on, true); K(pool, 'opacity', on, true);
    SPOT.forEach(([a], i) => S(a, 'hang', i ? .2 : .45));

    /* ---------- カメラ：[時刻, x, 高さ, z, 右へ向く角度, 上へ向く角度, 画面の回転] ---------- */
    // 外から見たテントは、題名の画面と同じ絵。最後のカメラは、題名の画面とぴったり同じ構図になる所まで下がる
    const GATE = 285, TW = 505, TH = TW * .75, PX = TW / 1600, vw = window.innerWidth / unit(), vh = window.innerHeight / unit(), FAR = GATE + P / (Math.max(vw / TW, vh / TH) * 1.03);
    const turn = still() ? 0 : 1;
    const R = 360 * turn, C = [[0, 0, 44, 262, 0, -5, 0, 'ease-out'], [6000, 0, 31, 178, 0, -1, 0], [8600, 0, 27, 100, 0, 1, 0], [11300, 0, 25, 40, 0, 3, 0], [12300, 8, 27, 74, -62, 0, 0, 'linear'], [14900, 3, 27, 60, -65, 1, 0], [16100, 6, 30, 76, -31, 2, 0, 'linear'], [18500, 2, 29, 64, -28, 2, 0],
      [19600, -2, 28, 74, 12, 13, 0], [20300, -2, 28, 70, 12, 13, 0, 'cubic-bezier(.6,0,.3,1)'], [21000, -2, 29, 68, 12, 14, R / 2, 'linear'], [22000, -2, 29, 66, 12, 14, R / 2 + 4 * turn], [23000, 0, 33, 118, 0, -9, R, 'linear'], [24400, 2, 30, 108, 1, -6, R],
      [25300, -8, 28, 76, 35, 1, R, 'linear'], [28100, -3, 27, 62, 33, 1, R], [29100, -14, 31, 64, 71, -1, R, 'linear'], [31700, -9, 30, 61, 73, -1, R], [33000, 8, 32, 80, -31, 12, R, 'linear'], [35300, 2, 32, 66, -30, 12, R], [36300, -6, 32, 74, 32, 9, R, 'linear'], [37700, -2, 32, 64, 31, 9, R],
      [38700, -40, 23, 112, -8, -2, R, 'linear'], [40000, -44, 22, 106, -5, -1, R], [41300, 0, 25, 122, 0, 9, R, 'linear'], [44600, 0, 26, 92, 0, 12, R, 'cubic-bezier(.45,0,.9,.75)'], [48400, 0, 27, GATE + 6, 0, 1, R, 'linear']];
    // 外では、先に下がり、あとから昇る。影の人が足元まで見え、最後に題名の構図へおさまる
    for (let i = 1; i <= 30; i++) { const p = i / 30, z = 1 - (1 - p) ** 2.3, q = Math.max(0, (p - .3) / .7), y = q * q * (3 - 2 * q); C.push([48400 + p * 9600, 3.2 * y, 27 + 56.5 * y, GATE + 6 + (FAR - GATE - 6) * z, 0, 1 - Math.min(1, p * 4), R, 'linear']); } C.push([59000, 3.2, 83.5, FAR, 0, 0, R]);
    [cam, ground, field].forEach((n) => K(n, 'transform', C.map(([t, x, y, z, yaw, up, roll, e]) => [t, `translateZ(${v(P)}) rotateZ(${roll}deg) rotateX(${up}deg) rotateY(${yaw}deg) translate3d(${v(-x)}, ${v(y)}, ${v(-z)})`, e]), true));

    /* ---------- 大王：最初から、いちばん奥の暗がりにいる ---------- */
    const kg = bake(board('', 152, 217.55, pos(0, -34, -208)), 'in_king.webp', 480, 687, 1); kg.style.clipPath = 'inset(0 0 15.7% 0)'; // 床より下は見せない
   
    K(kg, 'filter', [[0, 'brightness(.06) saturate(.4)'], [41200, 'brightness(.06) saturate(.4)'], [42200, 'brightness(.34) saturate(.5)'], [44600, 'brightness(.28) saturate(.5)']]);
    const glow = round(board('', 120, 120, pos(0, 40, -209.5)), WARM), eo = group([0, 44, 640, 960], pos(0, -34, -207), 152, '50% 100%'); dolls.pop();
    const eye = make('in-eye', eo); Object.assign(eye.style, { left: '30.9%', top: '33.2%', width: '38.2%', height: '10.9%' }); // 白目の形で切りとる
    eye.innerHTML = `<img src="${IMG}in_iris.webp" alt="" style="position:absolute;left:27.6%;top:-15%;width:44.7%">`; const iris = eye.firstChild;
    K(eye, 'scale', [[41250, '1 0'], [41650, '1 .35'], [41900, '1 .3'], [42250, '1 1'], [43820, '1 1'], [43900, '1 0'], [43990, '1 1'], [47700, '1 1'], [47780, '1 0'], [47870, '1 1']]);
    K(glow, 'opacity', [[41250, 0], [42300, .55], [44600, .45]]);
    T(iris, [[41250, 'none'], [42450, 'none'], [42600, 'translateX(-50%)'], [42950, 'translateX(-50%)'], [43080, 'translateX(50%)'], [43400, 'translateX(50%)'], [43540, 'scale(.8)'], [44650, 'scale(1.1)'], [49500, 'scale(1.25)']]);
    S(41250, 'watch', .22); S(43900, 'card_light', .4);

    /* ---------- 顔のない客。だれもいなかった席が、光の外で、いつのまにかうまっていく。動かず、ときどき全員が同じ向きに首をかしげる ---------- */
    const guest = (k, t, w, b) => { const g = group([0, 0, 200, 375], t, w, '50% 100%'); dolls.pop(); g.style.filter = `brightness(${b}) saturate(.6)`; part(g, `in_guest${k}.webp`, [0, 185, 200, 375]); g.head = part(g, `in_ghead${k}.webp`, [15, 0, 185, 230], '50% 84%'); return g; };
    const NOD = [[14300, 9], [18800, 0], [23600, -10], [26700, 0], [30600, 10], [33600, 0], [36500, -9], [38900, 13]], seats = [];
    [[166, 0], [184, 13], [202, 26]].forEach(([d, y], k) => { const half = d * Math.tan(17.2 * Math.PI / 180); for (let i = -3; i <= 3; i++) for (let x = -half + 12; x < half - 6; x += 24) seats.push([i * 34, d - 1, x, y + 3, k]); });
    seats.forEach(([a, d, x, y, k], i) => { const q = (i * 37 % seats.length) / seats.length; if (q > .62) return; // 6割ほどの席に、ばらばらの順で
      const g = guest((i * 7 + k) % 4, arc(a, d, x, y, 10), 14.5, .3 - k * .06), t0 = 12000 + q / .62 * 26000; K(g.out, 'opacity', [[t0, 0], [t0 + 1500, 1]], true);
      const l = [[0, 'none']]; NOD.forEach(([t, r]) => l.push([t, l[l.length - 1][1], 'ease-in-out'], [t + 340, `rotate(${r}deg)`])); l.push([47300, 'rotate(13deg)'], [47640, 'rotate(-11deg)']); T(g.head, l); });
    [118, 142, 166, 190].forEach((z, j) => [-1, 1].forEach((k) => { for (let i = 0; i < 3; i++) { // 通路ぞいの客は、カメラが通りすぎると、こちらを向いている
      const n = (i * 3 + j + (k > 0 ? 2 : 0)) % 4, g = guest(n, `${pos(k * (24 + i * 20), 4, z - .6)} rotateY(${k * -8}deg)`, 15, .34), back = part(g, `in_gback${n}.webp`, [15, 0, 185, 230], '50% 84%'), t0 = 47250 + j * 130 + i * 60; show(g, 43900);
      K(back, 'opacity', [[t0, 1, 'step-end'], [t0 + 1, 0]]); K(g.head, 'opacity', [[t0, 0, 'step-end'], [t0 + 1, 1]]); T(g.head, [[t0, 'rotate(0deg)'], [t0 + 700, 'rotate(0deg)'], [t0 + 1000, `rotate(${k * 12}deg)`]]); } }));

    /* ---------- 団長。壁の影だけは、おじぎをしない ---------- */
    const sg = round(board('', 190, 170, pos(0, 6, -194)), [[0, 'rgba(168,140,96,.8)'], [.6, 'rgba(120,84,60,.32)'], [1, 'rgba(120,84,60,0)']]); K(sg, 'opacity', [[8640, 0, 'step-end'], [8700, .4, 'step-end'], [8770, .05, 'step-end'], [8850, .5], [11200, .5], [11600, 0]]);
    const sh = bake(make('in-d', board('', 118, 148.6, pos(0, 14, -193))), 'in_master.webp', 190, 239, 0); K(sh, 'opacity', [[8640, 0, 'step-end'], [8850, .78], [11200, .78], [11600, 0]]); T(sh, [[8640, 'none'], [10350, 'none'], [10700, 'rotate(-7deg)'], [11600, 'rotate(-9deg) scale(1.12)']]);
    const m = doll('in_master.webp', arc(0, 148), 46, '50% 100%', [[3, 50], [50, 96], [97, 50]]); light(m, 8640, 11200); foot(arc(0, 148), 34);
    { const at = [[0, arc(0, 148)], [24480, arc(35, 163, 2)], [28150, arc(72, 121, 41)], [31900, arc(0, 148)], [59000, arc(0, 148)]]; K(m.out, 'transform', at.map(([a, b]) => [a, b, 'step-end'])); } // 光の外の団長は、いつのまにか次の芸のうしろに立っている
    T(m, [[8640, 'none'], [9300, 'none'], [9800, 'rotate(4deg) scaleY(.82)'], [10700, 'rotate(4deg) scaleY(.82)'], [11000, 'none'], ...after(11250)]);

    /* 8：ナイフ投げ。持った札がまっ二つになる */
    let t = 11500; { const g = group([52, 74, 587, 850], arc(-64, 128), 47, '50% 100%', [[60, 93], [80, 86]]); foot(arc(-64, 128, -1), 44); part(g, 'in_knife.webp', g.box); light(g, 11700, 14900);
      const h1 = part(g, 'in_half1.webp', [143, 413, 337, 678]), h2 = part(g, 'in_half2.webp', [228, 475, 427, 747]);
      T(g, [[t, 'none'], [t + 800, 'rotate(-2deg)'], [t + 1900, 'rotate(0)'], [t + 2300, 'rotate(-6deg)', 'ease-in'], [t + 2440, 'rotate(6deg)'], [t + 2700, 'rotate(0)'], ...after(14950, -1)]);
      [[-9, 50, 200], [-11, 33, 172], [26, 30, -12], [9, 17, 38]].forEach(([x, y, r], i) => { const o = board('', 18, 0, arc(-64, 127.4, x, y)), k = make('in-d', o), h = t + 640 + i * 400; k.innerHTML = `<img src="${IMG}act_knife.webp" alt="">`; k.style.transformOrigin = '6% 45%';
        T(k, [[h - 190, `${U(x < 0 ? 30 : -30, -34, 0, 3)} rotate(${r + 40}deg)`, 'ease-in'], [h, `${U(0, 0)} rotate(${r}deg)`], [h + 90, `${U(0, 0)} rotate(${r + 7}deg)`], [h + 180, `${U(0, 0)} rotate(${r - 4}deg)`], [h + 260, `${U(0, 0)} rotate(${r}deg)`]]); show(k, h - 190); light(k, 11700, 14900); S(h - 60, 'slash', .26); S(h, 'drop', .32); });
      T(h1, [[t, 'translate(4%,1%)'], [t + 2400, 'translate(4%,1%)', 'ease-out'], [t + 2700, 'translate(-24%,-16%) rotate(-14deg)', 'ease-in'], [t + 3500, 'translate(-60%,52%) rotate(-60deg)']]);
      T(h2, [[t, 'translate(-6%,-2%)'], [t + 2400, 'translate(-6%,-2%)', 'ease-out'], [t + 2700, 'translate(22%,4%) rotate(12deg)', 'ease-in'], [t + 3500, 'translate(66%,26%) rotate(70deg)']]); S(t + 2380, 'se_8', .4); }

    /* 7：箱が投げわたされ → 10：帽子にのまれて消える */
    t = 15100; { const A = (x, y, z = 0) => arc(-30, 128 - z, x, y), mg = (n) => light(n, 15300, 18500);
      const j = doll('in_juggler.webp', A(-25, 0), 36, '35% 100%', [[18, 96], [92, 88]]); mg(j); foot(A(-32, 0), 26); T(j, [...hop(t, t + 3200, 400, 1.2, 2), ...after(18550, -1)]);
      ['in_ball1.webp', 'in_ball2.webp', 'in_ball3.webp', 'act_ball.webp'].forEach((f, i) => { const b = doll(f, A(-26, 52), 6), l = []; dolls.pop(); for (let k = 0; k <= 33; k++) { const p = (k / 9 + i / 4) * 6.283; l.push([t + 200 + k * 100, [Math.cos(p) * 13, Math.sin(p) * 8 + 7], 'linear']); } l[l.length - 1][2] = 'ease-in'; l.push([18900, [(i - 1.5) * 9, -52, 200]], [19000, [(i - 1.5) * 10, -52, 220]]); T(b, l); mg(b); });
      const mz = doll('in_magician.webp', A(23, 0), 38, '68% 100%', [[72, 97], [96, 63]]); mg(mz); foot(A(30, 0), 22); T(mz, [[t, 'none'], [t + 1900, 'rotate(0)'], [t + 2250, 'rotate(-3deg) scaleY(.96)'], [t + 2500, 'rotate(2deg)'], ...after(18600)]);
      const b = doll('act_parcel.webp', A(-7, 23, .5), 18); T(b, [[t, [0, 0, 6]], [t + 700, [0, 2, 3]], [t + 1200, [-4, -3, 10], 'cubic-bezier(.2,.6,.5,1)'], [t + 1750, [10, 38, 190, .8], 'ease-in'], [t + 2250, [24, 14, 350, .18]]]); show(b, t + 200, t + 2260); mg(b);
      S(t + 150, 'se_7', .25); S(t + 1250, 'card_crumple', .25); S(t + 2240, 'se_10', .4); }

    /* J：空中ブランコ。会場ごと、さかさまになる */
    t = 18700; { const g = doll('in_trapeze.webp', arc(12, 138, 0, 38), 30, '50% -130%'); g.insertAdjacentHTML('beforeend', '<i class="in-rope" style="left:9.6%"></i><i class="in-rope" style="left:88.2%"></i>'); light(g, 18900, 22100);
      const l = []; for (let i = 0; i < 6; i++) l.push([t + i * 780, `rotate(${(i % 2 ? 13 : -14) * (1 - i * .08)}deg)`]); for (let i = 0, q = 23800; q < 58800; i++, q += 1500) l.push([q, `rotate(${i % 2 ? 2.5 : -2.5}deg)`]); T(g, l); S(t + 100, 'se_J', .3); S(t + 1600, 'revolution', .2); }

    /* 9：一輪車。闇の中を回り、とつぜん逆に走る */
    t = 22300; { const c = doll('in_cycle.webp', 'none', 26, '35% 88%', [[58, 96]]), l = [], r = []; light(c, 22500, 24500);
      for (let i = 0; i <= 24; i++) { const [x, z] = rideAt(i); l.push([t + i * 100, `${pos(x, 0, z)} scaleX(${i < 11 ? 1 : -1})`, 'linear']); } K(c.out, 'transform', l, true); const fs = flat('', 22, 7, 0, 0); round(fs, [[0, 'rgba(3,1,6,.85)'], [.5, 'rgba(3,1,6,.6)'], [1, 'rgba(3,1,6,0)']]); K(fs, 'transform', l.map(([a, , e], i) => { const [x, z] = rideAt(i); return [a, `${pos(x - 4, 0, z)} rotateX(90deg)`, e]; }), true); show(fs, t);
      T(c, [[t, 'rotate(8deg)'], [t + 900, 'rotate(8deg)'], [t + 1100, 'rotate(-14deg)'], [t + 1300, 'rotate(8deg)'], [t + 2300, 'rotate(8deg)'], ...after(24700)]); show(c, t); S(t + 200, 'se_9', .3); S(t + 1120, 'hang', .3); }

    /* Q：人間大砲 → 4：象の盾がはじき返す */
    t = 24700; { const A = (x, y, z = 0) => arc(34, 128 - z, x, y), mg = (n) => light(n, 24900, 28100), hit = t + 2080;
      const e = doll('in_elephant.webp', A(26, 0), 36, '50% 100%', [[9, 89], [91, 89]]); mg(e); foot(A(26, 0), 26); T(e, [[t, 'rotate(-4deg)'], [t + 500, 'rotate(4deg)'], [t + 1000, 'rotate(-4deg)'], [t + 1500, 'rotate(3deg)'], [hit, 'rotate(0)', 'ease-out'], [hit + 150, 'rotate(9deg)'], [hit + 420, 'rotate(-5deg)'], [hit + 700, 'rotate(2deg)'], [hit + 1000, 'rotate(0)'], ...after(28150)]);
      const c = group([52, 218, 562, 814], A(-20, 0, .3), 52, '25% 95%'); part(c, 'in_cannon.webp', [52, 420, 400, 814]); const f = part(c, 'in_bomber.webp', [237, 218, 562, 562]); mg(c); foot(A(-27, 0), 40);
      T(c, [[t, 'none'], [t + 1000, 'rotate(0)'], [t + 1500, 'rotate(-1.5deg)'], [t + 1560, 'rotate(1.5deg)'], [t + 1620, 'rotate(-1.5deg)'], [t + 1700, 'rotate(0)', 'ease-out'], [t + 1790, 'translateX(-9%) rotate(-7deg)'], [t + 2200, 'none'], [t + 3700, 'none']]);
      T(f, [[t, 'translate(-7%,7%) scale(.9)'], [t + 900, 'none'], [t + 1450, 'translate(-9%,9%) scale(.88)', 'ease-in'], [t + 1720, 'translate(-4%,4%)', 'linear'], [hit, 'translate(66%,-14%) rotate(30deg) scale(.8)', 'ease-out'], [hit + 500, 'translate(-10%,-150%) rotate(-300deg) scale(.8)', 'ease-in'], [hit + 1100, 'translate(-60%,-520%) rotate(-560deg) scale(.7)']]); show(f, 0, hit + 1100);
      const b = doll('act_burst.webp', A(2, 34, 1), 30); T(b, [[t + 1700, 'scale(.2) rotate(-20deg)', 'ease-out'], [t + 1850, 'scale(1.1)'], [t + 2050, 'scale(.9)']]); show(b, t + 1700, t + 2060);
      const b2 = doll('act_stars.webp', A(22, 30, 1), 21); T(b2, [[hit, 'scale(.2) rotate(-20deg)', 'ease-out'], [hit + 160, 'scale(1.2)'], [hit + 420, 'scale(1) rotate(12deg)']]); show(b2, hit, hit + 420);
      bits(12, A(2, 40, 1), t + 1720, ['#8d8570', '#8a4a1c', '#5c1620'], 40); S(t + 700, 'se_Q', .25); S(t + 1700, 'boom', .45); S(hit, 'shield', .4); }

    /* 5：組体操 → 2：猿が札を2枚落とす */
    t = 28300; { const A = (x, y, z = 0) => arc(72, 128 - z, x, y), g = group([80, 117, 558, 887], A(-5, 0), 38, '50% 100%'), base = part(g, 'in_base5.webp', [80, 592, 558, 887]), tl = part(g, 'in_top5l.webp', [172, 374, 301, 691], '50% 100%'), tr = part(g, 'in_top5r.webp', [336, 374, 467, 691], '50% 100%'), plus = part(g, 'in_plus5.webp', [177, 117, 463, 400]); light(g, 28500, 31700); foot(A(-5, 0), 48);
      T(base, [[t, 'translateY(0)'], [t + 780, 'none', 'ease-out'], [t + 860, 'translateY(3%) scaleY(.94)'], [t + 1000, 'none'], [t + 1180, 'none', 'ease-out'], [t + 1260, 'translateY(3%) scaleY(.94)'], [t + 1400, 'none']]);
      T(tl, [[t + 400, 'translateY(-260%) rotate(-30deg)', 'ease-in'], [t + 800, 'none'], [t + 900, 'translateY(-4%)'], [t + 1000, 'none']]); T(tr, [[t + 800, 'translateY(-260%) rotate(30deg)', 'ease-in'], [t + 1200, 'none'], [t + 1300, 'translateY(-4%)'], [t + 1400, 'none']]); show(tl, t + 400); show(tr, t + 800);
      T(plus, [[t + 1200, 'translateY(-300%) rotate(180deg)', 'ease-in'], [t + 1600, 'none'], [t + 1720, 'translateY(-10%) rotate(4deg)'], [t + 1850, 'none']]); show(plus, t + 1200);
      T(g, [[t, 'none'], [t + 1700, 'none'], [t + 2100, 'rotate(2.5deg)'], [t + 2600, 'rotate(-3deg)'], [t + 3100, 'rotate(3deg)'], ...after(31750, -1)]);
      const k = doll('in_monkey.webp', A(26, 38, .5), 25); T(k, [[t + 1700, [40, 40, 50], 'ease-out'], [t + 2250, [2, 4, -14], 'ease-in-out'], [t + 2750, [0, 0, 10], 'ease-in'], [t + 3400, [44, 54, 150]]]); show(k, t + 1700, t + 3500); light(k, 28500, 31700);
      [[4, -30, -200], [-5, -34, 240]].forEach(([x, y, r], i) => { const c = doll('in_card.webp', A(26, 26, 1), 12), s = t + 2350 + i * 160; T(c, [[s, [0, 8, 0], 'ease-in'], [s + 300, [x * .5, -4, r * .3], 'linear'], [s + 900, [x * 2.4, -27, r]]]); show(c, s); light(c, 28500, 31700); }); S(t + 350, 'se_5', .3); S(t + 1600, 'hang', .3); S(t + 2150, 'se_2', .35); S(t + 2500, 'drop', .3); }

    /* 6：柱の上の灰から、火の鳥 */
    t = 31900; { const A = (x, y, z = 0) => arc(-30, 160 - z, x, y); const col = doll(null, A(0, 0), 26); col.style.height = v(33);
      canvas(col, 260, 330, (g) => { const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; box(24, 20, 212, 300, '#5a1720'); for (let i = 0; i < 4; i++) box(24 + i * 60, 20, 30, 300, '#43101a'); // 火の鳥がとまる台
        box(8, 8, 244, 26, '#a98645'); box(8, 30, 244, 6, '#6d5226'); box(8, 296, 244, 34, '#8d6e37'); g.setLineDash([9, 7]); g.lineWidth = 2; g.strokeStyle = 'rgba(240,224,184,.7)'; g.strokeRect(34, 48, 192, 236); }); light(col, 32100, 35300);
      const g = group([28, 161, 613, 812], A(0, 30.5, .5), 66, '50% 96%'), fl = (n, k) => { const l = [[t + 1100, `rotate(${-74 * k}deg) scale(.5)`, 'ease-out'], [t + 1650, `rotate(${10 * k}deg)`]]; for (let i = 0; i < 4; i++) l.push([t + 2050 + i * 400, `rotate(${(i % 2 ? 10 : -26) * k}deg)`]); l.push([t + 3700, `rotate(${-48 * k}deg)`], [45300, `rotate(${-48 * k}deg)`], [46100, `rotate(${6 * k}deg)`], [59000, `rotate(${-10 * k}deg)`]); T(n, l); };
      fl(part(g, 'in_wingl.webp', [28, 162, 263, 686], '88% 50%'), 1); fl(part(g, 'in_wingr.webp', [385, 161, 613, 683], '12% 50%'), -1); part(g, 'in_bird.webp', [228, 244, 404, 776]);
      T(g, [[t + 700, 'scale(.05,.02)', 'ease-out'], [t + 1200, 'scale(.35,.7)', 'cubic-bezier(.2,.9,.3,1.2)'], [t + 1700, 'none'], [t + 2300, 'translateY(-1.5%)'], [t + 2900, 'translateY(0)'], [t + 3500, 'translateY(-1.5%)'], ...after(35400)]); show(g, t + 700); light(g, 32100, 35300);
      const ash = doll('in_ash.webp', A(0, 32, 1), 27, '50% 100%'); light(ash, 32100, 35300); T(ash, [[t, 'none'], [t + 300, 'scale(1.04,.94)'], [t + 500, 'scale(.98,1.06)'], [t + 700, 'scale(1.06,.9)'], [t + 1000, 'scale(1.1,.6)'], [t + 3700, 'scale(1.1,.6)']]);
      const gl = round(board('', 90, 90, A(0, 14, -3)), WARM); K(gl, 'opacity', [[t, 0], [t + 900, .3], [t + 1300, .1], [t + 1900, .5], [t + 3300, .35], [t + 3700, 0]]);
      bits(18, A(0, 38, 1.5), t + 1150, ['#a84a1e', '#a8792a', '#6a1420', '#54504c'], 42, 1.7); S(t + 200, 'card_crumple', .2); S(t + 1050, 'se_6', .4); }

    /* A：綱の上のカメレオン。色を変え、消える（そのあとは、いない） */
    t = 35500; { const A = (x, y, z = 0) => arc(32, 150 - z, x, y); const r = board('in-line3', 150, .8, `${A(12, 45.6)} rotate(-1.6deg)`); r.style.filter = 'brightness(.35)';
      const c = doll('in_chameleon.webp', A(0, 30, .5), 66, '50% 70%'); T(c, [[t, [-7, 0, -2]], [t + 500, [-4, 1, 2]], [t + 1000, [0, 0, -2]], [t + 1500, [2, 1, 1]], [t + 2600, [2, 0, 0]]]);
      const h = (d, b, s = .8) => `hue-rotate(${d}deg) brightness(${b}) saturate(${s})`; K(c, 'filter', [[35700, h(0, .06), 'step-end'], [35830, h(0, .9), 'step-end'], [t + 600, h(95, .9), 'step-end'], [t + 950, h(190, .9), 'step-end'], [t + 1300, h(285, .9), 'step-end'], [t + 1600, h(30, .8, .3)], [t + 2200, h(30, .3, 0)]]); K(c, 'opacity', [[t, 1], [t + 1600, 1], [t + 2050, .05], [t + 2300, 0]]); [0, 1, 2].forEach((i) => S(t + 600 + i * 350, 'select', .16)); S(t + 1500, 'se_A', .3); }

    /* 3：ネズミが、さかさの王冠をはこんでくる。明かりが全部落ちる */
    t = 37900; { const g = group([73, 209, 595, 824], arc(-46, 74), 34, '50% 100%'), mi = part(g, 'in_mice.webp', [73, 484, 595, 824], '50% 100%'), cr = part(g, 'in_crown.webp', [73, 209, 565, 514]); light(g, 38000, 40050);
      T(g, [[t, [82, 0], 'linear'], [t + 1600, [0, 0]], [t + 2100, 'none'], ...after(40150)]); show(g, t); T(mi, hop(t, t + 1680, 240, 0, 2).map(([a, val], i) => [a, `translateY(${i % 2 ? -5 : 0}%)`])); T(cr, hop(t, t + 1680, 240, 0, 3).map(([a, val], i) => [a, `translateY(${i % 2 ? 0 : -9}%) rotate(${i % 4 < 2 ? 3 : -3}deg)`])); S(t + 100, 'se_3', .3); }

    /* ---------- 天井からおりてくる、大きな手。人形たちを起こしているのは、この手 ---------- */
    const hand = (at, w, side, moves) => { const g = group([0, 0, 420, 640], at, w, '50% 0'); dolls.pop(); const f = [[62, 276, -6], [140, 306, -2], [222, 306, 2], [300, 272, 7]].map(([x, y, a], i) => { const n = part(g, 'in_finger.webp', [x, y, x + 78, y + 268], '50% 8%'); // 指と、その先の糸
        T(n, moves.map(([t, r]) => [t + i * 90, `rotate(${a + r * (i % 2 ? .6 : 1) * (i === 3 ? -1 : 1)}deg) scaleY(${(1 - Math.abs(r) * .012).toFixed(3)})`])); return n; });
      part(g, 'in_palm.webp', [0, 0, 420, 380]); const th = part(g, 'in_finger.webp', side > 0 ? [-14, 150, 58, 398] : [362, 150, 434, 398], '50% 8%'); T(th, moves.map(([t, r]) => [t, `rotate(${side * (24 + r * .5)}deg)`])); return g; };
    const PULL = [[44600, 0], [45000, 14], [45350, -4], [45700, 16], [46050, 0], [46400, 15], [46800, -3], [47250, 4], [47500, 20], [50000, 20]];
    [-1, 1].forEach((k) => { const g = hand(pos(k * 63, 78, -70), 46, k, PULL); g.style.filter = 'brightness(.4) saturate(.6)'; T(g, [[44500, [0, 90]], [45300, [0, 0]], [47300, [0, 0]], [47550, [0, 5]]]); show(g, 44500);
      [0, 1, 2, 3].forEach((i) => { const s = make('in-hang', board('', 1, 78, pos(k * 63 + (i - 1.5) * 9, 12, -70.5))); K(s, 'opacity', [[45200, 0], [45600, 1]]); }); });
    { const w = round(board('', 170, 150, arc(72, 207, -34, 0)), [[0, 'rgba(190,156,104,.75)'], [.55, 'rgba(140,96,66,.34)'], [1, 'rgba(120,84,60,0)']]); K(w, 'opacity', [[28500, 0], [29200, .6], [31400, .6], [31800, 0]], true);
      const g = hand(arc(72, 205, -38, 40), 58, 1, [[28700, 0], [29300, 12], [29900, -3], [30500, 14], [31100, 0], [31700, 10]]); g.style.filter = 'brightness(0) blur(2px)'; K(g, 'opacity', [[28500, 0], [29200, .85], [31400, .85], [31800, 0]], true); T(g, [[28500, [0, 26]], [29400, [0, 0]], [31600, [0, -3]]]); } // 組体操のうしろの壁に、手の影だけがうつる
    S(44600, 'hang', .3); S(47400, 'hang', .3);

    /* ---------- 空いた糸。最後に、だれもいない場所へ明かりが当たり、線だけがゆらゆらと、見えない人形をあやつっている（そのすぐあと、外の黒い影がテントへ歩いてくる） ---------- */
    { const Z = 34, W = 40, H = 150, Q = 10; let g; canvas(board('', W, H, pos(0, 0, Z)), W * Q, H * Q, (c) => { g = c; });
      const lines = [[-3.2, 34, 0], [3.2, 34, 0], [-9.5, 17, 1], [9.5, 17, -1], [-4.6, 7, -1], [4.6, 7, 1]]; // 頭、手、足につながるはずの6本：横の位置、先の高さ、上下の向き
      frames.push((t) => { // 糸は毎回描きなおす。先へいくほど大きくしなり、左右が交互に上下して、歩かせているように見える
        if (t < 45000 || t > 51400) return; g.clearRect(0, 0, W * Q, H * Q); const q = Math.min(1, (t - 45000) / 1700), drop = (1 - q) ** 2 * 80, go = Math.min(1, Math.max(0, (t - 46400) / 900));
        lines.forEach(([x, y, k], n) => { const end = H - y - drop - go * k * 3.6 * Math.sin(t * .0058), ph = n * 1.7; if (end <= 0) return; const f = g.createLinearGradient(0, 0, 0, end * Q); f.addColorStop(0, 'rgba(236,226,198,0)'); f.addColorStop(.5, 'rgba(236,226,198,.5)'); f.addColorStop(.93, 'rgba(246,238,214,.95)'); f.addColorStop(1, 'rgba(246,238,214,0)');
          g.strokeStyle = f; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath();
          for (let i = 0; i <= 40; i++) { const u = i / 40, low = Math.max(0, (u - .3) / .7); g.lineTo((W / 2 + x + (.35 + go) * (2.5 * low * low * Math.sin(t * .0029 + ph) + 1.15 * low * Math.sin(u * 13 - t * .0062 + ph))) * Q, u * end * Q); } g.stroke(); }); });
      const pl = round(flat('', 46, 34, 0, Z, -.55), [[0, 'rgba(226,212,168,.8)'], [.6, 'rgba(200,184,140,.42)'], [1, 'rgba(200,184,140,0)']]), bm = canvas(board('', 46, 190, pos(0, -.6, Z - 3)), 92, 190, (c) => { c.filter = 'blur(3px)'; c.beginPath(); c.moveTo(42, 0); c.lineTo(50, 0); c.lineTo(80, 190); c.lineTo(12, 190); c.fillStyle = '#d6ceaa'; c.fill(); c.filter = 'none'; fade(c, 'destination-in', 0, 0, 0, 190, [[0, 'rgba(0,0,0,.04)'], [1, 'rgba(0,0,0,.26)']]); });
      [pl, bm].forEach((n) => K(n, 'opacity', [[46500, 0, 'step-end'], [46560, .8, 'step-end'], [46640, .1, 'step-end'], [46720, 1], [51000, 1]], true)); S(46500, 'card_light', .3); S(47300, 'hang', .14); S(48340, 'hang', .12); }

    /* ---------- カメラは入口から外へ抜ける。題名の画面と同じ大テントへ、ひとつの黒い影が歩いていく ---------- */
    const OUT = 47600; [cam, ground].forEach((n) => K(n.parentNode, 'opacity', [[51300, 1, 'step-end'], [51350, 0]], true)); // 入口が光でうまったら、中はもう描かない
    cam = field; const tent = (z, paint) => canvas(board('', TW, 1440 * PX, pos(10 * PX, -575 * PX, z)), 1600, 1440, (g) => { const i = new Image(); i.onload = () => { g.drawImage(i, 0, 0, 1600, 1200); g.translate(0, 2400); g.scale(1, -1); g.drawImage(i, 0, 0, 1600, 1200); g.setTransform(1, 0, 0, 1, 0, 0); paint(g); }; /* 縦長の画面で足りなくなる手前の草地は、折り返して足す */ i.src = `${IMG}bg_title.jpg`; });
    const DOOR = [[790, 684], [808, 740], [826, 800], [843, 866], [737, 862], [757, 790], [774, 736]], gate = (g) => { g.beginPath(); DOOR.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
    show(tent(GATE, (g) => { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(5,3,10,.2)'; g.fillRect(0, 0, 1600, 1440); g.globalCompositeOperation = 'destination-out'; g.filter = 'blur(1.5px)'; g.fillStyle = '#000'; gate(g); }), OUT);
    // 入口の明かり。ともるまでは、中の暗がりから大王の目がこちらを見ている
    const door = canvas(board('', 190 * PX, 250 * PX, pos(0, -30 * PX, GATE + .3)), 190, 250, (g) => { const i = new Image(); i.onload = () => { g.filter = 'blur(3px)'; g.lineWidth = 16; g.lineJoin = 'round'; g.beginPath(); DOOR.forEach(([x, y]) => g.lineTo(x - 695, y - 645)); g.closePath(); g.fill(); g.stroke(); g.filter = 'none'; g.globalCompositeOperation = 'source-in'; g.drawImage(i, 695, 645, 190, 250, 0, 0, 190, 250); }; i.src = `${IMG}bg_title.jpg`; });
    K(door, 'opacity', [[OUT, 0], [50000, 0, 'step-end'], [50080, .5, 'step-end'], [50170, .1, 'step-end'], [50300, .35], [51200, 1], [59000, 1]], true);
    const lay = (w, h) => { const n = board('', w, h, 'none'); n.style.transformOrigin = '50% 100%'; return n; }; // 地面に寝かせる板（下の端が手前）
    const spill = canvas(lay(120, 150), 120, 150, (g) => { g.filter = 'blur(5px)'; g.beginPath(); g.moveTo(46, 0); g.lineTo(74, 0); g.lineTo(112, 150); g.lineTo(8, 150); g.fillStyle = '#e8b870'; g.fill(); g.filter = 'none'; fade(g, 'destination-in', 0, 0, 0, 150, [[0, 'rgba(0,0,0,.42)'], [1, 'rgba(0,0,0,0)']]); }); spill.style.transform = `${pos(0, .1, GATE + 150)} rotateX(90deg)`; K(spill, 'opacity', [[50300, 0], [51300, 1]], true);
    // 影の人（オーナー）。カメラのわきを通り、入口の光へ向かう
    const W0 = 49600, W1 = 59000, Z0 = GATE + (FAR - GATE) * .6, Z1 = GATE + (FAR - GATE) * .13, X0 = 20, og = group([0, 0, 420, 738], 'none', 25, '50% 100%'); dolls.pop();
    const l1 = part(og, 'in_leg.webp', [128, 560, 212, 747], '50% 8%'), l2 = part(og, 'in_leg.webp', [208, 560, 292, 747], '50% 8%'), tk = part(og, 'in_trunk.webp', [-14, 440, 176, 601], '55% 10%'); part(og, 'in_owner.webp', [0, 0, 420, 640]); const lamp = part(og, 'in_lantern.webp', [240, 414, 400, 636], '50% 6%');
    og.style.filter = 'brightness(0)'; show(og, W0); K(og.out, 'transform', [[W0, pos(X0, 0, Z0), 'linear'], [W1, pos(0, 0, Z1)]], true);
    const w = [], w2 = [], sway = []; for (let i = 0; W0 + i * 550 <= W1; i++) { const a = W0 + i * 550; w.push([a, `rotate(${i % 2 ? 10 : -10}deg)`]); w2.push([a, `rotate(${i % 2 ? -10 : 10}deg)`]); sway.push([a, `translateY(${i % 2 ? -1 : 0}%) rotate(${i % 2 ? 1 : -1}deg)`]); } T(l1, w); T(l2, w2); T(tk, w2.map(([a, b]) => [a, b.replace('10', '4')])); T(lamp, w.map(([a, b]) => [a, b.replace('10', '5')])); T(og, sway);
    // 入口の光を背に、手前へのびる長い影
    const osh = canvas(lay(25, 78), 100, 312, (g) => { const i = new Image(); i.onload = () => { g.translate(0, 312); g.scale(1, -1); g.filter = 'blur(2px)'; g.drawImage(i, 0, 0, 100, 268); g.fillRect(37, 230, 12, 82); g.fillRect(53, 230, 12, 82); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none'; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, 100, 312); fade(g, 'destination-in', 0, 0, 0, 312, [[0, 'rgba(0,0,0,.85)'], [1, 'rgba(0,0,0,.1)']]); }; i.src = `${IMG}in_owner.webp`; });
    K(osh, 'transform', [[W0, `${pos(X0, .3, Z0 + 77.5)} rotateX(90deg)`, 'linear'], [W1, `${pos(0, .3, Z1 + 77.5)} rotateX(90deg)`]], true); K(osh, 'opacity', [[50300, 0], [51300, 1]], true);
    [[-60, 40, 330, .16], [90, 90, 300, .13]].forEach(([x, z, wd, o], i) => { const f = board('in-fog', wd, wd * .42, pos(x, -wd * .2, GATE + z)); f.style.opacity = o; K(bake(make('', f), 'fx_fog.webp', 256, 108, .8), 'transform', [[OUT, U(i ? 20 : -20, 0), 'linear'], [LENGTH, U(i ? -30 : 30, 0)]], true); });
    S(48300, 'card_shuffle', .22); S(50080, 'card_light', .3);
    sounds.sort((a, b) => a[0] - b[0]);
  }

  /* ---------- 映す ---------- */
  const FILES = ['fx_fog.webp', ...['knife', 'parcel', 'ball', 'burst', 'stars'].map((n) => `act_${n}.webp`),
    ...['wall', 'floor', 'tier', 'pole', 'flags', 'chair', 'palm', 'finger', ...[0, 1, 2, 3].flatMap((i) => [`guest${i}`, `ghead${i}`, `gback${i}`]), 'owner', 'leg', 'lantern', 'trunk', 'master', 'knife', 'half1', 'half2', 'juggler', 'ball1', 'ball2', 'ball3', 'magician', 'card', 'trapeze', 'cycle', 'cannon', 'bomber', 'elephant', 'base5', 'top5l', 'top5r', 'plus5', 'monkey', 'bird', 'wingl', 'wingr', 'ash', 'chameleon', 'mice', 'crown', 'king', 'iris'].map((n) => `in_${n}.webp`), 'bg_title.jpg'];
  let loaded = null;
  const load = () => loaded || (loaded = Promise.race([Promise.all(FILES.map((f) => { const i = new Image(); i.src = IMG + f; return (i.decode ? i.decode() : Promise.resolve()).catch(() => {}); })), new Promise((r) => setTimeout(r, 9000))]));

  const unit = () => Math.min(window.innerWidth / (window.innerHeight > window.innerWidth ? 84 : 100), window.innerHeight / 62);
  const fit = (m) => m.style.setProperty('--u', `${unit()}px`);

  let now = null;
  function run(audio, onEnd) {
    const m = document.createElement('div'); m.className = 'cc-intro'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'オープニングの映像');
    m.innerHTML = '<button type="button" class="in-skip">とばす</button>';
    document.body.appendChild(m); fit(m); build(m);
    const resize = () => fit(m); window.addEventListener('resize', resize);
    const st = now = { m, t: 0, last: performance.now(), next: 0, frame: -1, over: false, held: false };
    const draw = () => {
      smooth.forEach((a) => { a.currentTime = st.t; }); frames.forEach((f) => f(st.t)); // カメラと明かりは、なめらかに
      const f = Math.floor(st.t * FPS / 1000); if (f === st.frame) return; st.frame = f;
      slow.forEach((a) => { a.currentTime = f * 1000 / FPS; });
      if (!still() && f % 2 === 0) dolls.forEach((d) => { d.style.rotate = `${((Math.random() - .5) * .8).toFixed(2)}deg`; }); // コマ撮りの、わずかなゆれ
    };
    st.draw = draw;
    const end = () => {
      if (st.over) return; st.over = true; window.CircusCurtain.set(true);
      let v = audio ? audio.volume : 0; const fade = setInterval(() => { v -= .05; if (!audio || v <= 0) { clearInterval(fade); audio && audio.pause(); } else audio.volume = v; }, 60);
      setTimeout(() => { window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', hide); m.remove(); now = null; cam = ground = field = dolls = frames = slow = smooth = sounds = null; onEnd && onEnd(); }, 760);
    };
    const hide = () => { if (!audio) return; if (document.hidden) audio.pause(); else if (!st.over) audio.play().catch(() => {}); };
    document.addEventListener('visibilitychange', hide);
    m.querySelector('.in-skip').onclick = () => { play('card_light', .6); end(); };
    const tick = (at) => {
      if (st.over) return;
      if (!st.held) { const dt = Math.min(at - st.last, 200); st.t += dt; // 曲とずれたら、曲に合わせる
        if (audio && !audio.paused && audio.currentTime > 0 && Math.abs(audio.currentTime * 1000 - st.t) > 160) st.t = audio.currentTime * 1000;
        while (st.next < sounds.length && sounds[st.next][0] <= st.t) { const [w, n, v] = sounds[st.next++]; if (st.t - w < 400) play(n, v); }
        if (st.t >= LENGTH - 500) return end(); draw(); }
      st.last = at; requestAnimationFrame(tick);
    };
    draw(); requestAnimationFrame((at) => { st.last = at; tick(at); });
  }

  window.CircusIntro = {
    LENGTH,
    /* 初めて開いた時だけ。友だちの招待から来た人は、先に部屋へ通す */
    wanted() { try { return !localStorage.getItem(KEY) && !/[?&]room=/.test(location.search); } catch (e) { return false; } },
    seen() { try { localStorage.setItem(KEY, '1'); } catch (e) { /* 保存できなくても遊べる */ } },
    /* 幕を閉じ、絵がそろったら始める。onStart で題名の曲を止め、onEnd で題名の画面にもどす */
    start(onStart, onEnd) {
      if (now) return;
      this.seen(); onStart && onStart();
      const audio = new Audio(`circus/audio/bgm_intro.m4a${VER}`); audio.volume = .32; audio.play().then(() => { if (!now) { audio.pause(); audio.currentTime = 0; } }).catch(() => {}); // 押した時に鳴らしておかないと、スマホでは後から鳴らせない
      window.CircusCurtain.set(true);
      Promise.all([load(), new Promise((r) => setTimeout(r, 700))]).then(() => { run(audio, onEnd); audio.currentTime = 0; audio.play().catch(() => {}); setTimeout(() => window.CircusCurtain.set(false), 80); })
        .catch((e) => { console.error(e); audio.pause(); document.querySelectorAll('.cc-intro').forEach((n) => n.remove()); now = null; onEnd && onEnd(); }); // 映せない端末では、そのまま題名の画面へ
    },
    /* 幕の前の案内：音を出すには1回押してもらう必要がある */
    gate(onStart, onEnd) {
      const c = document.getElementById('cc-curtain'), box = c.querySelector('.cc-curtain-text'); if (box.classList.contains('gate')) return;
      load(); c.classList.remove('boot'); box.classList.add('gate');
      box.innerHTML = '<b>ようこそ、サーカスへ。</b><button type="button" class="in-open">幕を開ける</button><small>約1分の映像です。音が出ます。</small><button type="button" class="in-pass">とばして始める</button>';
      const plain = () => { box.classList.remove('gate'); box.innerHTML = '<b></b><small>読み込んでいます</small>'; };
      box.querySelector('.in-open').onclick = () => { plain(); box.querySelector('b').textContent = 'まもなく、幕が上がります。'; this.start(onStart, onEnd); };
      box.querySelector('.in-pass').onclick = () => { this.seen(); plain(); box.querySelector('b').textContent = 'ようこそ、サーカスへ。'; onEnd && onEnd(true); };
    },
    /* 確かめる時に、好きな時刻で止める */
    hold(ms) { if (!now) return false; now.held = ms !== null; if (ms !== null) { now.t = ms; now.frame = -1; now.draw(); } return true; }
  };
})();
