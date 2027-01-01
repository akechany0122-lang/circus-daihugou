/* 真夜中のサーカス：見た目と音だけを担当する。ルール・通信・進行には触れない。 */
(function () {
  const AUDIO = 'circus/audio/';
  const SE = AUDIO + 'se/';
  const EXT = '.wav?2'; // 音を作り直したら数字を上げる（端末に残った古い音を鳴らさないため）
  const cache = {};
  let lastRevSound = 0;

  /* 効果音は、先に波形まで読んでおいて鳴らす（スマホで <audio> を鳴らすたびに動きが止まるのを防ぐ） */
  const NAMES = ['card_light', 'card_play', 'card_crumple', 'start', 'ready', 'shield', 'slash', 'watch', 'select', 'revolution', 'win', 'card_shuffle', 'boom', 'drop', 'slap', 'hang', ...['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'JOKER'].map((r) => 'se_' + r)];
  const waves = {};
  let ac = null;
  function wake() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        NAMES.forEach((n) => fetch(SE + n + EXT).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then((w) => { waves[n] = w; }).catch(() => {}));
      }
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch (e) { ac = null; }
  }
  ['pointerup', 'touchend', 'keydown'].forEach((t) => document.addEventListener(t, wake, { capture: true, passive: true }));

  function play(name, volume) {
    try {
      if (ac && ac.state === 'running' && waves[name]) {
        const src = ac.createBufferSource(), g = ac.createGain();
        src.buffer = waves[name];
        g.gain.value = volume === undefined ? 0.5 : volume;
        src.connect(g); g.connect(ac.destination);
        src.start();
        return;
      }
      if (!cache[name]) { cache[name] = new Audio(SE + name + EXT); cache[name].preload = 'auto'; }
      const a = cache[name].cloneNode();
      a.volume = volume === undefined ? 0.5 : volume;
      const p = a.play();
      if (p) p.catch(() => {});
    } catch (e) { /* 音が出せない環境では黙って進む */ }
  }

  /* 曲：再生の部品は1つだけを使い回す。スマホは「タップで一度鳴らした部品」しか、後から自由に鳴らせないため
     （場面ごとに新しく作ると、幕の後や通信で始まった試合で断られて、無音のままになる）。
     止まっていたら、次のタップ・画面に戻った時・数秒ごとの見回りで鳴らし直す */
  const Music = {
    el: null, want: null, got: {}, last: -1, stuck: 0,
    url(f) { return this.got[f] || f; },
    load(f) { // 先に丸ごと受け取っておく。通信が切れても、くり返しの頭で止まらない
      if (this.got[f] === undefined) { this.got[f] = null; fetch(f).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { this.got[f] = URL.createObjectURL(new Blob([b], { type: 'audio/mp4' })); }).catch(() => { delete this.got[f]; }); }
    },
    set(f, volume) {
      if (!this.el) {
        this.el = new Audio(); this.el.loop = true; this.el.preload = 'auto';
        this.el.addEventListener('pause', () => setTimeout(() => this.keep(), 400));
        this.el.addEventListener('ended', () => this.keep());
      }
      this.want = f; this.last = -1; this.stuck = 0;
      this.el.volume = volume; this.el.src = this.url(f); this.load(f); this.keep();
    },
    stop() { this.want = null; if (this.el) this.el.pause(); },
    keep() {
      const a = this.el;
      if (!a || !this.want || document.hidden) return;
      if (a.error) { a.src = this.url(this.want); a.load(); }
      if (a.paused) { const p = a.play(); if (p) p.catch(() => {}); }
    },
    watch() { // 鳴っているはずなのに進んでいない時は、読み直す
      const a = this.el;
      if (!a || !this.want || document.hidden) { this.last = -1; return; }
      this.stuck = !a.paused && a.currentTime === this.last ? this.stuck + 1 : 0; this.last = a.currentTime;
      if (this.stuck >= 3) { this.stuck = 0; a.src = this.url(this.want); a.load(); }
      this.keep();
    }
  };
  ['pointerup', 'touchend', 'click', 'keydown'].forEach((t) => document.addEventListener(t, () => Music.keep(), { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (Music.el) Music.el.pause(); } else { Music.keep(); if (ac) wake(); } });
  ['pageshow', 'focus'].forEach((t) => window.addEventListener(t, () => Music.keep()));
  setInterval(() => Music.watch(), 2000);

  const RANK_SE = { '5_SOLO': '5', '10_NO_EFFECT': '5', 'Joker': 'JOKER' };

  window.CircusAudio = {
    play,
    music: Music,
    install(sm) {
      sm._playBGM = (file, type) => { if (sm.bgmType === type && Music.want) { Music.keep(); return; } sm.bgmType = type; Music.set(file, sm.bgmVolume); };
      sm.stopBGM = () => { sm.bgmType = null; Music.stop(); };
      sm.flushPendingBGM = () => Music.keep();
      sm.playTitleBGM = () => sm._playBGM(AUDIO + 'bgm_title.m4a', 'title');
      sm.playHomeBGM = () => sm._playBGM(AUDIO + 'bgm_home.m4a', 'home');
      sm.playGameBGM = () => sm._playBGM(AUDIO + 'bgm_battle.m4a', 'game');
      sm.playLightPaperSE = () => play('card_light', 0.7);
      sm.playPaperSE = () => play('card_play', 0.6);
      sm.playCrumpleSE = () => play('card_crumple', 0.45);
      sm.playStartSE = () => { if (Date.now() - lastRevSound > 600) play('start', 0.4); };
      sm.playReadySE = () => play('ready', 0.45);
      sm.playShieldMissSE = () => play('shield', 0.5);
      sm.playSlashSE = () => play('slap', 0.75);            // 2：はたかれて、札が落ちる
      sm.playExplosionSE = () => play('boom', 0.55);       // Q：大砲がとどろく
      sm.playEffectSE = (rank) => {
        if (rank === 'kwatch_start.mp3') return play('watch', 0.45);
        if (rank === 'select.mp3') return play('select', 0.4);
        play('se_' + (RANK_SE[rank] || rank), 0.55);
      };
    }
  };

  /* 場面に合わせて舞台と音を切り替える */
  let prev = { revolution: false, over: false };
  /* 演出の速さ（CPU対戦のみ）。選んだ値は端末に保存する */
  const SPEEDS = [['ふつう', 1], ['はやい', 1.6], ['さいそく', 2.5]];
  let speedIndex = 0;
  try { speedIndex = Math.min(SPEEDS.length - 1, Math.max(0, parseInt(localStorage.getItem('cc_speed'), 10) || 0)); } catch (e) {}
  let online = false;
  const rate = () => (online ? 1 : SPEEDS[speedIndex][1]);
  const FAST_TARGETS = '.rev-gorgeous-overlay, .cc-live-tag, .cc-mini, .card';
  document.addEventListener('animationstart', (e) => {
    if (rate() === 1 || !e.target.closest || !e.target.closest(FAST_TARGETS)) return;
    e.target.getAnimations({ subtree: true }).forEach((a) => {
      if (a.effect && a.effect.getComputedTiming().iterations !== Infinity) a.playbackRate = rate();
    });
  }, true);
  function speedButton() {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cc-speed';
    const label = () => { b.textContent = `演出：${SPEEDS[speedIndex][0]}`; };
    label();
    b.addEventListener('click', () => {
      speedIndex = (speedIndex + 1) % SPEEDS.length;
      try { localStorage.setItem('cc_speed', speedIndex); } catch (e) {}
      label();
      play('select', 0.3);
    });
    document.body.appendChild(b);
  }
  if (document.body) speedButton(); else document.addEventListener('DOMContentLoaded', speedButton);

  window.CircusFX = {
    speed: () => SPEEDS[speedIndex][1],
    scene({ playing, revolution, back, reverse, over, online: isOnline, choosing, lesson }) {
      const c = document.body.classList;
      online = !!isOnline;
      c.toggle('cc-online', online);
      c.toggle('cc-playing', !!playing);
      c.toggle('cc-rev', !!(playing && revolution));
      c.toggle('cc-back', !!(playing && back));
      c.toggle('cc-ccw', !!(playing && reverse));
      c.toggle('cc-over', !!(playing && over));
      c.toggle('cc-choosing', !!(playing && choosing));
      c.toggle('cc-lesson', !!(playing && lesson));
      if (playing) window.scrollTo({ top: 0, behavior: 'instant' });
      if (playing) window.CircusActs && window.CircusActs.warm();
      if (!playing || over) window.CircusSign && window.CircusSign.clear();
      if (!playing || over) document.querySelector('.cc-log')?.remove();
      if (playing && revolution !== prev.revolution) { lastRevSound = Date.now(); play('revolution', 0.55); }
      if (playing && over && !prev.over) play('win', 0.5);
      prev = { revolution, over };
    }
  };

  /* 手番の合図・出来事の記録・着地の演出 */
  let lastBanner = 0;
  Object.assign(window.CircusFX, {
    yourTurn() {
      if (Date.now() - lastBanner < 1500) return;
      lastBanner = Date.now();
      setTimeout(() => {
        const d = document.createElement('div');
        d.className = 'cc-turn';
        d.textContent = 'あなたの番';
        document.body.appendChild(d);
        play('select', 0.3);
        setTimeout(() => d.remove(), 1150);
      }, 250);
    },
    log(text, aura) {
      let box = document.querySelector('.cc-log');
      if (!box) { box = document.createElement('div'); box.className = 'cc-log'; document.body.appendChild(box); }
      const line = document.createElement('div');
      line.textContent = text;
      if (aura) line.style.setProperty('--aura', aura);
      box.appendChild(line);
      while (box.children.length > 3) box.firstChild.remove();
    },
    clearLog() { document.querySelector('.cc-log')?.remove(); },
    impact(aura) {
      const area = document.querySelector('.play-area');
      if (!area || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const r = area.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const make = (cls) => {
        const d = document.createElement('div');
        d.className = cls;
        d.style.cssText = `left:${x}px;top:${y}px`;
        d.style.setProperty('--aura', aura || '#f0d99a');
        document.body.appendChild(d);
        return d;
      };
      const ring = make('cc-ring');
      setTimeout(() => ring.remove(), 600);
      for (let i = 0; i < (r.width < 300 ? 7 : 14); i++) {
        const sp = make('cc-spark');
        const ang = Math.random() * Math.PI * 2, dist = 50 + Math.random() * 90;
        sp.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist + 30}px) scale(0)`, opacity: 0 }],
          { duration: 450 + Math.random() * 350, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => sp.remove();
      }
    }
  });

  /* 舞台の輪を、場（札が置かれる位置）の中心に合わせて置く。
     背景画像に描き込まず、実際の UI の位置を測って重ねるので、どの画面の形でもずれない。 */
  /* 画面の形と大きさの割合。--u（長さ）と --s（倍率）を、配置の決まり（phone.css・wide.css）と演出が共通で使う */
  const TALL = window.matchMedia('(max-width: 768px), (orientation: portrait)');
  const Fit = { tall: true, s: 1 };
  function fit() {
    // 開いた直後や一部のアプリ内ブラウザでは、innerWidth が実際より広く返ることがある。狭いほうを使う
    // （広いほうを信じると、スマホなのにすべてが大きくなる）
    const w = Math.min(window.innerWidth, document.documentElement.clientWidth || Infinity), h = window.innerHeight;
    Fit.tall = TALL.matches;
    Fit.s = w < 600 && Fit.tall ? 1 : Fit.tall ? Math.max(1, Math.min(w / 560, h / 860, 2.4)) : Math.max(0.6, Math.min(w / 1080, h / 760, 2));
    document.documentElement.style.setProperty('--u', `${Fit.s}px`);
    document.documentElement.style.setProperty('--s', Fit.s);
    low();
  }
  /* 横向きのスマホには「縦にしてください」を出す。
     文字の入力中は、キーボードの分だけ画面が低くなって横長に見えるので、向きとは見なさない */
  function low() {
    const w = window.innerWidth, h = window.innerHeight;
    const typing = document.activeElement && document.activeElement.matches('input, textarea');
    const upright = window.screen.orientation && /^portrait/.test(window.screen.orientation.type);
    document.documentElement.classList.toggle('cc-low', w > h && h <= 480 && !typing && !upright);
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('pageshow', fit); window.addEventListener('load', fit);
  document.addEventListener('focusin', low);
  document.addEventListener('focusout', () => setTimeout(low, 600)); // キーボードが閉じて、高さが戻るのを待つ
  window.CircusFit = { get: () => ({ ...Fit, w: window.innerWidth, h: window.innerHeight }) };

  let lastLayout = '';
  function layout() {
    if (!document.body.classList.contains('cc-playing')) { lastLayout = ''; return; }
    const table = document.querySelector('.table-container');
    const area = document.querySelector('.play-area');
    if (!table || !area) { lastLayout = ''; return; }
    let ring = table.querySelector(':scope > .cc-ring-stage');
    if (!ring) {
      ring = document.createElement('div');
      ring.className = 'cc-ring-stage';
      ring.setAttribute('aria-hidden', 'true');
      // 床のチョークの矢印（回り順）と、輪に吊るす小旗（革命・Jバック）
      ring.innerHTML = '<i></i><i class="rev"></i><span class="cc-way"><b></b></span>';
      table.prepend(ring);
      table.querySelector(':scope > .cc-ring-flags')?.remove();
      const f = document.createElement('div'); // 場を暗くする幕より手前に置いて、いつでも読めるようにする
      f.className = 'cc-ring-flags';
      f.innerHTML = '<span class="cc-flags"><em class="f-rev">革命</em><em class="f-back">Jバック</em></span>';
      ring.after(f);
      lastLayout = '';
    }
    const t = table.getBoundingClientRect(), r = area.getBoundingClientRect();
    const cx = r.left + r.width / 2 - t.left, cy = r.top + r.height / 2 - t.top;
    const vw = t.width, vh = t.height;
    // 輪は、どの画面でも同じくらいの丸み（高さ＝幅の8割）に見せる。スマホだけは幅いっぱいに使う
    // 横長：上の席と手札の間、左右の席の内側に収まる、いちばん大きい輪
    const u = Fit.s;
    let h = !Fit.tall ? Math.min(vh - 354 * u, (vw - 400 * u) * 0.8) : vw < 600 ? Math.min(vw * 0.98 * 0.82, vh * 0.42) : Math.min(vw * 0.98 * 0.8, vh * 0.5);
    if (Fit.tall) { // 縦長：相手の名前の下から始まる大きさまで。名前や顔に、輪をかけない
      const names = [...table.querySelectorAll('.player-pos:not(.pos-bottom) .player-status')].map((e) => e.getBoundingClientRect().bottom);
      if (names.length) h = Math.max(120, Math.min(h, 2 * (cy - (Math.max(...names) - t.top) - 5 * u)));
    }
    const w = Fit.tall && vw < 600 ? vw * 0.98 : h / 0.8;
    const key = [cx, cy, w, h].map(Math.round).join();
    if (key === lastLayout) return;
    lastLayout = key;
    [ring, table.querySelector(':scope > .cc-ring-flags')].forEach((e) => e && Object.assign(e.style, { left: `${cx}px`, top: `${cy}px`, width: `${w}px`, height: `${h}px` }));
    ring.style.setProperty('--w', `${w}px`);
    ring.style.setProperty('--flat', h / w);
  }
  setInterval(layout, 800);
  window.addEventListener('resize', () => { lastLayout = ''; layout(); });

  /* 札にカーソルを合わせたときだけ、描かれている団員の名前を出す */
  let tip = null, tipFor = null;
  function hideTip() { if (tip) tip.remove(); tip = tipFor = null; }
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch' || !e.target.closest) return;
    const host = e.target.closest('.card:not(.back), .explanation-item');
    if (host && host === tipFor) return;
    hideTip();
    if (!host || host.matches('.selected, .mobile-selected, .cc-asked')) return;
    const src = host.matches('[data-cast]') ? host : host.querySelector('.tcg-art[data-cast]');
    if (!src || !src.dataset.cast) return;
    tipFor = host;
    tip = document.createElement('div');
    tip.className = 'cc-tip';
    tip.textContent = src.dataset.cast;
    // 手札にカーソルを合わせたときは、同じ札の中に能力も書く（選んだ後は、下の説明だけにする）
    if (src.dataset.desc && host.closest('.player-0') && !document.querySelector('.cc-preview')) {
      const d = document.createElement('small');
      d.textContent = src.dataset.desc;
      tip.append(d);
    }
    document.body.appendChild(tip);
    const b = host.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = `${Math.max(6, Math.min(window.innerWidth - w - 6, b.left + b.width / 2 - w / 2))}px`;
    // 札の説明が出ている間は、重ならないよう札の下に出す
    tip.style.top = `${document.querySelector('.cc-preview') ? b.bottom + 6 : Math.max(6, b.top - h - 8)}px`;
  });
  document.addEventListener('pointerdown', hideTip, true);
  document.addEventListener('scroll', hideTip, true);
  setInterval(() => { if (tipFor && (!tipFor.isConnected || tipFor.matches('.selected, .mobile-selected, .cc-asked'))) hideTip(); }, 400);

  /* 霧と、舞う灰 */
  function atmosphere() {
    const fx = document.createElement('div');
    fx.className = 'cc-fx';
    fx.setAttribute('aria-hidden', 'true');
    fx.innerHTML = '<div class="cc-fog"></div><div class="cc-fog b"></div>';
    for (let i = 0; i < 26; i++) {
      const a = document.createElement('i');
      const s = 1 + Math.random() * 2.5;
      a.className = 'cc-ash';
      a.style.cssText = `left:${Math.random() * 100}%;width:${s}px;height:${s}px;opacity:${0.18 + Math.random() * 0.4};` +
        `animation-duration:${14 + Math.random() * 20}s;animation-delay:-${Math.random() * 30}s`;
      fx.appendChild(a);
    }
    document.body.appendChild(fx);
  }
  if (document.body) atmosphere(); else document.addEventListener('DOMContentLoaded', atmosphere);

  // 下のリンク（遊び方・規約・プライバシー）を、画面の中の窓で開く
  document.addEventListener('click', (e) => {
    const link = e.target.closest && e.target.closest('body > footer a[href^="#"]');
    if (!link) return;
    e.preventDefault();
    const start = document.querySelector(link.getAttribute('href'));
    if (!start) return;
    const box = document.createElement('div');
    box.className = 'cc-doc';
    box.innerHTML = '<div class="cc-doc-box" role="dialog" aria-modal="true"><button class="cc-doc-close" aria-label="閉じる">×</button><div class="cc-doc-body"></div></div>';
    const body = box.querySelector('.cc-doc-body');
    for (let n = start; n && (n === start || n.tagName !== 'H2'); n = n.nextElementSibling) {
      if (n.tagName === 'HR') continue;
      const c = n.cloneNode(true);
      c.removeAttribute('id');
      body.appendChild(c);
    }
    const onKey = (ev) => { if (ev.key === 'Escape') close(); };
    const close = () => { box.remove(); document.removeEventListener('keydown', onKey); };
    box.addEventListener('click', (ev) => { if (ev.target === box || ev.target.closest('.cc-doc-close')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(box);
    box.querySelector('.cc-doc-close').focus();
  });
})();
