/* 札ごとの芸（カットイン）と、順位の看板。見た目だけを担当し、ルールや進行には触れない。
   動かすのは transform と opacity だけ（スマホでもなめらかに動くように）。寸法は札の幅を 100em とする。 */
(function () {
  const IMG = 'circus/img/';
  const FACES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'JOKER'].map((r) => `card_${r}.webp`);
  const PARTS = ['ball', 'band', 'board', 'board2', 'board3', 'board4', 'burst', 'cat', 'chip', 'crowng', 'down', 'drum', 'hat', 'knife', 'lens', 'parcel', 'patch', 'plus', 'ribbon', 'flag1', 'flag2', 'way', 'spin', 'stars', 'up', 'wheel', 'wing', 'slap', 'pow'].map((n) => `act_${n}.webp`);

  // part(部品, 幅, 中心x, 中心y, 動きの名前, 開始の秒)。x・y は札の左上からの位置（札は 100×150）
  const part = (name, w, x, y, cls, delay, extra) =>
    `<i class="${cls}" style="left:${x}em;top:${y}em;width:${w}em;margin-left:${-w / 2}em;animation-delay:${delay || 0}s;${extra || ''}"><img src="${IMG}${name}" alt=""></i>`;
  const p = (n) => `act_${n}.webp`;
  const BACK = 'card_back.webp';
  const COLORS = ['#c79a4c', '#a3242e', '#e6d9bb', '#6a4296', '#3d67c2', '#5e8c4a'];
  // 紙ふぶき：毎回同じ形にならないよう、向きだけ散らす
  const bits = (n, y, delay) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, d = 70 + Math.random() * 55;
    return `<i class="a-bit" style="left:50em;top:${y}em;background:${COLORS[i % COLORS.length]};--x:${Math.cos(a) * d}em;--y:${Math.sin(a) * d}em;--r:${Math.round(a * 200)}deg;animation-delay:${delay + Math.random() * 0.08}s"></i>`;
  }).join('');

  const ACTS = {
    // 3：王冠が落ちてきて、ネズミの上にのる
    3: { front: () => part(p('crowng'), 68, 58, -8, 'a-crown', 0.45) + bits(10, 10, 0.8) },
    // 4：大きな玉が転がってきて盾になり、飛んでくる札をはじく
    4: { back: () => part(p('drum'), 178, 50, 75, 'a-drum', 0.2) + part(BACK, 24, 50, 75, 'a-hit h1', 0.9) + part(BACK, 24, 50, 75, 'a-hit h2', 1.1) + part(BACK, 24, 50, 75, 'a-hit h3', 1.3) },
    // 6：炎の翼がひらき、札がうしろから舞い上がる
    6: {
      back: () => part(p('wing'), 118, 116, 58, 'a-wing', 0.25) + part(p('wing'), 118, -16, 58, 'a-wing l', 0.25),
      front: () => part(BACK, 27, -8, 150, 'a-rise', 0.75) + part(BACK, 27, 50, 158, 'a-rise', 0.95) + part(BACK, 27, 108, 150, 'a-rise', 1.15)
    },
    // 7：玉をさばいてから、贈りものの札を となりへ放る
    7: {
      back: () => part(p('ball'), 20, 50, -2, 'a-jug', 0.3) + part(p('ball'), 20, 50, -2, 'a-jug', 0.5) + part(p('ball'), 20, 50, -2, 'a-jug', 0.7),
      front: () => part(p('parcel'), 46, 50, 105, 'a-toss', 0.85)
    },
    // 8：帯をナイフが横切り、帯がまっぷたつに落ちる
    8: {
      back: () => ['t', 'b'].map((k) => part(p('band'), 262, 50, 75, `a-band ${k}`, 0.2)).join(''),
      front: () => part(p('knife'), 88, 50, 72, 'a-knife', 0.75) + part(p('knife'), 88, 50, 72, 'a-knife two', 1.0)
    },
    // 9：回っていた矢印が止まって消え、逆向きの矢印が回りだす
    9: { back: () => part(p('spin'), 196, 50, 75, 'a-spin', 0.1) + part(p('spin'), 196, 50, 75, 'a-spin two', 0.95) },
    // 10：札が帽子へ吸いこまれて消える
    10: { front: () => `<i class="a-hatwrap">${part(p('hat'), 104, 50, 112, 'a-hat', 0.2)}<i class="a-hole">${part(BACK, 30, 34, 60, 'a-drop', 0.7)}${part(BACK, 30, 64, 60, 'a-drop', 0.95)}</i></i>` + bits(9, 82, 1.45) },
    // J：上と下の矢印が、ひっくり返って入れ替わる
    J: { back: () => part(p('up'), 62, -16, 75, 'a-flip', 0.25) + part(p('down'), 62, 116, 75, 'a-flip', 0.25) },
    // Q：火の粉がはじけ、「どの数字？」の札が出る（飛んだ札は、この後の大砲の場面で見せる）
    Q: { front: () => bits(16, 75, 0.3) + `<i class="a-chip" style="left:50em;top:-14em;animation-delay:.3s"><img src="${IMG}${p('chip')}" alt=""><b>？</b></i>` },
    // K：虫めがねが、札の上をのぞいて回る
    K: { front: () => part(p('lens'), 78, 50, 80, 'a-lens', 0.2) },
    // A：化けられる4つの数字がならぶ
    A: { front: () => ['6', '7', 'Q', 'K'].map((t, i) => `<i class="a-chip" style="left:${-1 + i * 34}em;top:-14em;animation-delay:${0.25 + i * 0.14}s"><img src="${IMG}${p('chip')}" alt=""><b>${t}</b></i>`).join('') },
    // 2：サルの手が上から札をはたき、2枚がばらばらと落ちる
    2: { front: () => part(BACK, 36, 33, 6, 'a-knock', 0.1, '--t:-9deg;--x:-34em;--r:-150deg') + part(BACK, 36, 67, 6, 'a-knock', 0.1, '--t:9deg;--x:34em;--r:165deg') + part(p('pow'), 96, 50, 4, 'a-pow', 0.88) + part(p('slap'), 60, 50, -36, 'a-slap', 0.1) },
    // JOKER：七色の輪が回り、紙ふぶきが舞う
    Joker: { back: () => part(p('wheel'), 216, 50, 75, 'a-wheel', 0.15), front: () => bits(22, 70, 0.6) }
  };

  // 名前にそえる「ひとこと」。読む長さではなく、見て分かる長さにする
  const WORDS = { 3: '強さが逆に', 4: '能力をふせぐ', 6: '捨て札を拾う', 7: '次の人に渡す', 8: '場を流す', 9: '順番が逆に', 10: '手札を捨てる', J: '強さが逆に', Q: '数字を捨てさせる', K: '手札をのぞく', A: '能力をまねる', 2: '次の人が 2枚減る', Joker: '' };
  const PACE = 2; // 芸は場の上で短く見せるので、元の動きの2倍の速さで回す

  let warmed = null;
  window.CircusActs = {
    /* 初めて出す瞬間に絵の展開で止まらないよう、試合の始まりに読み込んでおく */
    warm() {
      if (warmed) return;
      warmed = [];
      const list = [...FACES, ...PARTS, BACK, 'card_frame.webp', 'card_frame_joker.webp'];
      const next = () => {
        const n = list.shift();
        if (!n) return;
        const im = new Image();
        im.src = IMG + n;
        warmed.push(im);
        (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => setTimeout(next, 30));
      };
      next(); next();
    },
    word: (rank, n) => (rank === '2' && n > 1 ? `次の人が ${n * 2}枚減る` : WORDS[rank] || ''), // 2だけは、出した枚数で減る数が変わる
    quick(el, rate) { if (el.getAnimations) el.getAnimations({ subtree: true }).forEach((a) => { a.playbackRate = PACE * (rate || 1); }); },
    html(rank, side, dull) {
      const act = !dull && ACTS[rank];
      return { __html: act && act[side] ? act[side]() : '' };
    }
  };

  /* ---------- 順位の看板：カットインや革命の絵が終わるのを待って、上から下りてくる ---------- */
  const SIGNS = [
    ['大富豪', 'であがり', p('board'), p('crowng')],
    ['富豪', 'であがり', p('board2'), p('stars')],
    ['貧民', 'であがり', p('board3'), p('patch')],
    ['大貧民', 'で終わり', p('board4'), p('cat')],
    ['平民', 'であがり', p('board3'), p('patch')] // 3人で遊ぶときの、まんなか
  ];
  const queue = [];
  let showing = false;
  const signHtml = (i, place, who) => `
    <span class="cc-rope l"></span><span class="cc-rope r"></span>
    <img class="cc-sign-board" src="${IMG}${SIGNS[i][2]}" alt=""><img class="cc-sign-deco" src="${IMG}${SIGNS[i][3]}" alt="">
    <span class="cc-sign-text">${who ? '<small></small>' : ''}<b>${SIGNS[i][0]}</b><em>${place}位${SIGNS[i][1]}</em></span>`;
  function pump() {
    if (showing || !queue.length) return;
    if (!document.body.classList.contains('cc-playing') || document.body.classList.contains('cc-over')) { queue.length = 0; return; }
    if (document.querySelector('.cc-act, .cc-movie, .selection-overlay-ui, .cc-turn, .cc-bomb, .cc-copied')) { setTimeout(pump, 120); return; }
    const { index, who, rate, place } = queue.shift();
    showing = true;
    const d = document.createElement('div');
    d.className = `cc-sign s${index === 4 ? 3 : index + 1}`;
    d.setAttribute('role', 'status');
    d.innerHTML = signHtml(index, place, who);
    d.querySelector('small').textContent = who;
    d.style.animationDuration = `${2.2 / rate}s`;
    document.body.appendChild(d);
    window.CircusAudio && window.CircusAudio.play('hang', 0.6);
    window.CircusAudio && window.CircusAudio.play(index === 0 ? 'win' : index === 3 ? 'card_crumple' : 'ready', 0.45);
    setTimeout(() => { d.remove(); showing = false; pump(); }, 2200 / rate);
  }
  window.CircusSign = {
    html: (i, place) => ({ __html: SIGNS[i] ? signHtml(i, place) : '' }),
    show(index, who, rate, place) { if (SIGNS[index] && !(rate > 5)) { queue.push({ index, who, place, rate: rate || 1 }); setTimeout(pump, index === 3 ? 100 : 1100 / (rate || 1)); } },
    busy: () => showing || queue.length > 0,
    clear() { queue.length = 0; showing = false; document.querySelectorAll('.cc-sign:not(.stay)').forEach((d) => d.remove()); }
  };
})();
