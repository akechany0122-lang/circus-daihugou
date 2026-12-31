/* 舞台の幕（読み込み画面）と、革命の紙芝居。見た目だけを担当し、ルールや進行には触れない。 */
(function () {
  const IMG = 'circus/img/';
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 幕：読み込み中は閉じ、終わると左右へ開く ---------- */
  const LINES = [
    '早く手札をなくした人が勝ち。',
    '8を出すと場が流れて、もう一度自分の番。',
    '3を3枚そろえると革命。弱いカードほど強くなる。',
    '5は、ほかのカードと組むと能力が使える。',
    '出せるカードがない時は、パスで次を待とう。'
  ];
  const el = () => document.getElementById('cc-curtain');
  window.CircusCurtain = {
    /* closed：閉じるか / instant：動かさず一気に閉じる（画面がもう切り替わっているとき） */
    set(closed, instant) {
      const c = el();
      if (!c || c.classList.contains('closed') === !!closed) return;
      if (closed) {
        c.classList.remove('boot');
        c.querySelector('b').textContent = LINES[Math.floor(Math.random() * LINES.length)];
        c.classList.toggle('instant', !!instant);
        if (instant) void c.offsetWidth;
      }
      c.classList.toggle('closed', !!closed);
      if (!instant) window.CircusAudio && window.CircusAudio.play('card_shuffle', closed ? 0.12 : 0.2);
    }
  };
  // 何かの理由で開く合図が来なくても、画面をふさいだままにしない
  setTimeout(() => { const c = el(); if (c && c.classList.contains('boot')) window.CircusCurtain.set(false); }, 20000);

  /* ---------- 革命の紙芝居（約7秒） ---------- */
  const PIECES = ['rev_king.webp', 'rev_mice.webp', 'rev_monkey.webp', 'rev_crown.webp', 'rev_back.jpg', 'act_kaku.webp', 'act_mei.webp', 'act_han.webp'];
  let warmed = false;
  const LENGTH = 6600; // 全体の長さ。最後の約1秒は、文字を読むための間
  const SLOW = 1.42;   // 動きを、この倍だけゆっくり見せる

  window.CircusMovie = {
    LENGTH,
    warm() { if (warmed) return; warmed = true; PIECES.forEach((n) => { new Image().src = IMG + n; }); },
    /* kind：'rev'（革命） / 'back'（反革命）。rate は演出の速さ */
    play(kind, rate) {
      document.querySelectorAll('.cc-movie').forEach((m) => m.remove());
      const back = kind === 'back';
      const m = document.createElement('div');
      m.className = `cc-movie ${kind}`;
      m.setAttribute('role', 'img');
      m.setAttribute('aria-label', back ? '反革命。大王が王座にもどった' : '革命。三匹のネズミが大王をたおした');
      const pic = (cls, file) => `<img class="${cls}" src="${IMG}${file}" alt="">`;
      m.innerHTML = `
        <div class="cc-sheet one">
          <div class="cc-scene">
            ${pic('p-monkey', 'rev_monkey.webp')}
            <div class="p-king">${pic('p-body', 'rev_king.webp')}${pic('p-crown', 'rev_crown.webp')}</div>
            ${pic('p-mice', 'rev_mice.webp')}
            <div class="cc-pow"></div>
          </div>
          <div class="cc-caption">${back ? '大王が、もどってきた' : '弱き者たちが、立ちあがる'}</div>
        </div>
        <div class="cc-sheet two">
          <div class="cc-scene stay">
            ${back ? `<div class="p-king">${pic('p-body', 'rev_king.webp')}${pic('p-crown', 'rev_crown.webp')}</div>` : `${pic('p-mice', 'rev_mice.webp')}${pic('p-crown won', 'rev_crown.webp')}`}
          </div>
          <div class="cc-title n${back ? 3 : 2}">${(back ? ['han', 'kaku', 'mei'] : ['kaku', 'mei']).map((n) => `<span><img src="${IMG}act_${n}.webp" alt=""></span>`).join('')}</div>
          <p class="cc-say">${back ? '強さが、元にもどる' : '弱いカードほど、強くなる'}</p>
        </div>`;
      document.body.appendChild(m);

      const r = (rate || 1) / SLOW;
      const go = (sel, frames, start, dur, easing) => {
        const n = sel ? m.querySelector(sel) : m;
        if (n) n.animate(frames, { delay: start / r, duration: dur / r, easing: easing || 'ease-out', fill: 'both' });
      };
      const sound = (name, at, vol) => setTimeout(() => m.isConnected && window.CircusAudio && window.CircusAudio.play(name, vol), at / r);
      const T = 'transform', still = reduced();

      if (still) {
        m.querySelector('.one').remove();
      } else {
        // 1枚目の絵が右から差し込まれる
        go('.one', [{ [T]: 'translateX(105%) rotate(2deg)' }, { [T]: 'none' }], 0, 320, 'cubic-bezier(.2,.9,.3,1)');
        go('.cc-caption', [{ opacity: 0, [T]: 'translate(-50%,-14px)' }, { opacity: 1, [T]: 'translate(-50%,0)' }], 260, 260);
        sound('card_play', 60, 0.4);
        if (!back) {
          // 王様は初めは堂々と、ネズミが来るとあわてる
          go('.p-king', [
            { [T]: 'translate(-50%,0) rotate(0)', offset: 0 },
            { [T]: 'translate(-50%,-2%) rotate(-3deg)', offset: .12 }, { [T]: 'translate(-50%,0) rotate(3deg)', offset: .24 },
            { [T]: 'translate(-50%,-2%) rotate(-4deg)', offset: .34 }, { [T]: 'translate(-50%,0) rotate(0)', offset: .42 },
            { [T]: 'translate(-44%,-14%) rotate(18deg)', offset: .52 }, { [T]: 'translate(-92%,-16%) rotate(88deg) scale(.8)', offset: .8 },
            { [T]: 'translate(-92%,-22%) rotate(82deg) scale(.8)', offset: .88 }, { [T]: 'translate(-92%,-17%) rotate(87deg) scale(.8)', offset: 1 }
          ], 700, 1900, 'linear');
          go('.p-monkey', [
            { [T]: 'translate(0,0) rotate(0)', offset: 0 }, { [T]: 'translate(0,-6%) rotate(5deg)', offset: .25 }, { [T]: 'translate(0,0) rotate(0)', offset: .45 },
            { [T]: 'translate(40%,-90%) rotate(200deg)', offset: .75 }, { [T]: 'translate(150%,-40%) rotate(420deg)', offset: 1 }
          ], 700, 1750, 'linear');
          const run = [];
          for (let i = 0; i <= 8; i++) run.push({ [T]: `translate(${-150 + i * 14.5}%, ${i % 2 ? -7 : 0}%) rotate(${i % 2 ? -3 : 2}deg)` });
          go('.p-mice', run, 420, 1050, 'linear');
          m.querySelector('.p-mice').animate(
            [{ [T]: 'translate(-34%,0)' }, { [T]: 'translate(-20%,-5%) rotate(-4deg)' }, { [T]: 'translate(-34%,0)' }],
            { delay: 1470 / r, duration: 420 / r, easing: 'ease-out', fill: 'forwards' });
          go('.p-crown', [
            { [T]: 'none', offset: 0 }, { [T]: 'translate(-90%,-190%) rotate(-160deg)', offset: .5 }, { [T]: 'translate(-330%,-60%) rotate(-380deg)', offset: 1 }
          ], 1560, 1000, 'linear');
        } else {
          go('.p-mice', [
            { [T]: 'translate(-50%,0)', offset: 0 }, { [T]: 'translate(-48%,-9%) rotate(-2deg)', offset: .17 }, { [T]: 'translate(-50%,0)', offset: .34 }, { [T]: 'translate(-48%,-9%) rotate(-2deg)', offset: .5 },
            { [T]: 'translate(-95%,-190%) rotate(-140deg)', offset: .76 }, { [T]: 'translate(-190%,-20%) rotate(-250deg)', offset: 1 }
          ], 500, 1900, 'linear');
          go('.p-king', [
            { [T]: 'translate(-50%,-190%)', offset: 0 }, { [T]: 'translate(-50%,3%) scale(1.06,.92)', offset: .6 },
            { [T]: 'translate(-50%,-4%) scale(.98,1.03)', offset: .8 }, { [T]: 'translate(-50%,0)', offset: 1 }
          ], 1050, 700, 'ease-in');
        }
        // ぶつかった瞬間：紙の星がはじけ、舞台がゆれる
        go('.cc-pow', [{ opacity: 0, [T]: 'translate(-50%,-50%) scale(.1) rotate(-20deg)' }, { opacity: 1, [T]: 'translate(-50%,-50%) scale(1.15) rotate(6deg)', offset: .3 }, { opacity: 1, [T]: 'translate(-50%,-50%) scale(1) rotate(0)', offset: .65 }, { opacity: 0, [T]: 'translate(-50%,-50%) scale(1.3)' }], 1450, 560);
        go('.cc-scene', [{ [T]: 'none' }, { [T]: 'translate(-9px,6px)' }, { [T]: 'translate(8px,-6px)' }, { [T]: 'translate(-6px,-4px)' }, { [T]: 'translate(4px,3px)' }, { [T]: 'none' }], 1470, 420, 'linear');
        sound('se_3', 480, 0.5); if (back) sound('se_K', 1500, 0.5);
        sound('boom', 1450, 0.4); sound('card_crumple', 1500, 0.45);
        // 紙ふぶき
        const colors = ['#b08a48', '#8a1a2a', '#e6d9bb', '#5b3a86', '#3f6fa8'];
        const scene = m.querySelector('.one .cc-scene');
        for (let i = 0; i < 26; i++) {
          const p = document.createElement('i');
          p.className = 'cc-bit';
          p.style.background = colors[i % colors.length];
          scene.appendChild(p);
          const a = Math.random() * Math.PI * 2, d = 22 + Math.random() * 40;
          p.animate([{ opacity: 0, [T]: 'translate(0,0) scale(.4)' }, { opacity: 1, [T]: `translate(${Math.cos(a) * d}vmin,${Math.sin(a) * d - 8}vmin) rotate(${a * 200}deg)`, offset: .4 }, { opacity: 0, [T]: `translate(${Math.cos(a) * d * 1.25}vmin,${Math.sin(a) * d + 34}vmin) rotate(${a * 500}deg)` }],
            { delay: 1480 / r, duration: (900 + Math.random() * 500) / r, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'both' });
        }
      }
      // 2枚目の絵へ差し替わり、ロープに吊られた切り文字が、1文字ずつ下りてくる
      go('.two', still ? [{ opacity: 0 }, { opacity: 1 }] : [{ [T]: 'translateX(105%) rotate(2deg)' }, { [T]: 'none' }], still ? 0 : 2560, 300, 'cubic-bezier(.2,.9,.3,1)');
      m.querySelectorAll('.cc-title span').forEach((n, i) => n.animate(
        still ? [{ opacity: 0 }, { opacity: 1 }] : [
          { [T]: `translateY(-75vh) rotate(${i % 2 ? 5 : -5}deg)`, offset: 0, easing: 'ease-in' }, { [T]: `translateY(2.4vh) rotate(${i % 2 ? -4 : 4}deg)`, offset: .42, easing: 'ease-out' },
          { [T]: `translateY(-1vh) rotate(${i % 2 ? 2.6 : -2.6}deg)`, offset: .62, easing: 'ease-in-out' }, { [T]: `translateY(0) rotate(${i % 2 ? -1.2 : 1.2}deg)`, offset: .82, easing: 'ease-in-out' }, { [T]: 'none', offset: 1 }],
        { delay: (still ? 200 : 2700 + i * 130) / r, duration: (still ? 200 : 820) / r, fill: 'both' }));
      if (!still) {
        go('.stay .p-mice, .stay .p-king', [{ [T]: 'translate(-50%,0)' }, { [T]: 'translate(-50%,-4%) rotate(-1.5deg)' }, { [T]: 'translate(-50%,0)' }], 3000, 460);
        for (let i = 0; i < (back ? 3 : 2); i++) sound('hang', 2960 + i * 130, 0.6);
      }
      go('.cc-say', [{ opacity: 0, [T]: 'translate(-50%,10px)' }, { opacity: 1, [T]: 'translate(-50%,0)' }], still ? 200 : 3180, 260);
      if (!still) { sound('card_play', 2580, 0.4); }
      sound('start', still ? 200 : 3060, 0.45);
      // 絵を引き抜くと、試合にもどる
      go(null, still ? [{ opacity: 1 }, { opacity: 0 }] : [{ [T]: 'none' }, { [T]: 'translateX(-105%) rotate(-2deg)' }], (LENGTH - 400) / SLOW, 400 / SLOW, 'ease-in');
      setTimeout(() => m.remove(), LENGTH / (rate || 1) + 40);
    }
  };
})();
