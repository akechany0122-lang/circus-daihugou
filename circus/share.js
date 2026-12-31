/* 結果の画像づくり（対戦の結果のシェアと、リンクを貼ったときに出る画像 share.jpg の両方で使う）
   と、人数の計測。計測に使う番号は、名前やチップの記録とは別のもの。 */
(function () {
  const W = 1200, H = 630, FONT = "'Shippori Mincho', 'Hiragino Mincho ProN', serif";
  const HOME = 'https://akechany0122-lang.github.io/circus-daihugou/';
  const load = (src) => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = 'circus/img/' + src; });
  const cover = (g, img, dy = .5) => { const s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s; g.drawImage(img, (W - w) / 2, (H - h) * dy, w, h); };
  const text = (g, s, x, y, size, color, weight = 800, max) => {
    g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = size * .22; g.shadowOffsetY = 3;
    g.fillText(s, x, y, max); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
  };
  // カード1枚。rank が無ければ裏面
  const card = (g, c, cx, cy, w, deg) => {
    const h = w * 1.5; g.save(); g.translate(cx, cy); g.rotate(deg * Math.PI / 180);
    const path = () => { const r = w * .06; g.beginPath(); g.moveTo(-w / 2 + r, -h / 2); g.arcTo(w / 2, -h / 2, w / 2, h / 2, r); g.arcTo(w / 2, h / 2, -w / 2, h / 2, r); g.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r); g.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r); g.closePath(); };
    g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 34; g.shadowOffsetY = 14; path(); g.fillStyle = '#160a10'; g.fill(); g.shadowColor = 'transparent';
    g.save(); path(); g.clip(); g.drawImage(c.art, -w / 2, -h / 2, w, h); g.restore();
    if (c.frame) {
      g.drawImage(c.frame, -w / 2, -h / 2, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
      const jk = c.rank === 'Joker'; g.font = `700 ${w * (jk ? .15 : .19)}px Cinzel, serif`; g.fillStyle = jk ? '#ffd86b' : '#fff3d2'; g.fillText(jk ? 'JK' : c.rank, -w * .31, -h * .375);
      if (c.name) { g.font = `800 ${w * .098}px ${FONT}`; g.fillStyle = '#f7ead0'; g.fillText(c.name, 0, h * .393, w * .74); }
    }
    g.restore();
  };
  const cardOf = async (rank, name) => rank
    ? { rank, name, art: await load(`card_${rank === 'Joker' ? 'JOKER' : rank}.webp`), frame: await load(rank === 'Joker' ? 'card_frame_joker.webp' : 'card_frame.webp') }
    : { art: await load('card_back.webp') };
  const start = async (words) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    if (document.fonts) await Promise.race([Promise.all([document.fonts.load(`800 40px ${FONT}`, words), document.fonts.load('700 40px Cinzel', '0123456789JQKA')]), new Promise(r => setTimeout(r, 4000))]).catch(() => {});
    return [c, c.getContext('2d')];
  };
  const toFile = (c) => new Promise((ok, ng) => c.toBlob(b => b ? ok(new File([b], 'circus-daihugou.jpg', { type: 'image/jpeg' })) : ng(new Error('画像を作れません')), 'image/jpeg', .9));

  window.CircusShare = {
    // o = { title: 大富豪, place: 1, seats: 4, rank: 最後に出したカード, name: そのカードの名前 }
    async result(o) {
      const lead = o.rank ? (o.place === 1 ? '決め手の1枚は' : '最後に出したのは') : '';
      const [c, g] = await start(o.title + lead + (o.name || '') + '「」位人中0123456789すべてのカードに能力がある大富豪');
      const [bg, logo, k] = await Promise.all([load(o.place === 1 ? 'bg_result.jpg' : 'bg_title.jpg'), load('title_logo.webp'), cardOf(o.rank, o.name)]);
      cover(g, bg, o.place === 1 ? 0 : .6);
      const s = g.createLinearGradient(0, 0, W, 0); s.addColorStop(0, 'rgba(10,4,8,.35)'); s.addColorStop(.42, 'rgba(10,4,8,.74)'); s.addColorStop(1, 'rgba(10,4,8,.78)'); g.fillStyle = s; g.fillRect(0, 0, W, H);
      if (o.place === 1) { const d = g.createLinearGradient(0, 470, 0, H); d.addColorStop(0, 'rgba(12,4,8,0)'); d.addColorStop(.6, 'rgba(12,4,8,.85)'); g.fillStyle = d; g.fillRect(0, 470, W, H - 470); } // 背景の王冠が文字に重ならないように
      card(g, k, 250, H / 2, 330, -5);
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      text(g, `${o.seats}人中 ${o.place}位`, 500, 104, 38, '#e8cf96');
      text(g, o.title, 490, 284, 186, o.place === 1 ? '#ffe3a0' : '#f3e6c8');
      if (lead) text(g, `${lead}「${o.name}」`, 500, 362, 36, '#f3e6c8', 800, 660);
      const lw = 360; g.drawImage(logo, 500, 396, lw, lw * logo.height / logo.width);
      g.textAlign = 'left'; text(g, 'すべてのカードに能力がある大富豪', 500, 602, 25, '#d9c7a0', 700);
      return toFile(c);
    },
    // リンクを貼ったときに出る画像（tools/share_image.html から使う）
    async cover() {
      const [c, g] = await start('すべてのカードに能力がある大富豪無料・登録なし・ブラウザで遊べます');
      const [bg, logo, ...cs] = await Promise.all([load('bg_title.jpg'), load('title_logo.webp'), cardOf('3'), cardOf('8'), cardOf('K')]);
      cover(g, bg, .55);
      const s = g.createLinearGradient(0, 0, W, 0); s.addColorStop(0, 'rgba(8,4,10,.68)'); s.addColorStop(.5, 'rgba(8,4,10,.4)'); s.addColorStop(1, 'rgba(8,4,10,0)'); g.fillStyle = s; g.fillRect(0, 0, W, H);
      card(g, cs[0], 738, 338, 224, -10); card(g, cs[1], 888, 314, 224, 0); card(g, cs[2], 1040, 338, 224, 10); // 左上の数字が見えるように、左から重ねる
      const lw = 540; g.drawImage(logo, 48, 62, lw, lw * logo.height / logo.width);
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      text(g, 'すべてのカードに', 56, 430, 50, '#ffe3a0'); text(g, '能力がある大富豪', 56, 498, 50, '#ffe3a0');
      text(g, '無料・登録なし・ブラウザで遊べます', 58, 562, 27, '#f3e6c8', 700);
      return toFile(c);
    },
    words: (o) => `「サーカスは大富豪」で、${o.place === 1 ? `${o.title}になりました！` : `${o.title}（${o.seats}人中${o.place}位）でした。`}\n${o.rank && o.place === 1 ? `決め手の1枚は「${o.name}」。` : 'すべてのカードに能力がある大富豪です。'}\n#サーカスは大富豪`,
    url: HOME + '?from=share'
  };

  // ---- 人数の計測 ----
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 数えられないだけ */ } } };
  const q = new URLSearchParams(location.search);
  if (q.has('nocount')) store.set('cc_nocount', q.get('nocount') === '0' ? '0' : '1'); // 作った人の端末は数えない（?nocount で切り、?nocount=0 でもどす）
  const source = (() => {
    const from = (q.get('from') || '').toLowerCase(); if (/^[a-z0-9_-]{1,20}$/.test(from)) return from;
    if (q.has('room')) return 'invite';
    let h = ''; try { h = new URL(document.referrer).hostname; } catch (e) { return 'direct'; }
    if (h === location.hostname) return 'direct';
    const hit = [[/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'x'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'], [/(^|\.)tiktok\.com$/, 'tiktok'], [/(^|\.)freegame-mugen\.jp$/, 'mugen'], [/(^|\.)(google|bing|yahoo)\./, 'search']].find(([r]) => r.test(h));
    return hit ? hit[1] : 'other';
  })();
  const on = () => (/\.github\.io$/.test(location.hostname) || window.__countTest) && store.get('cc_nocount') !== '1';
  const visitor = () => {
    let v = store.get('cc_visit');
    if (!v) { v = '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)); store.set('cc_visit', v); if (store.get('cc_visit') !== v) return null; }
    return v;
  };
  // 失敗しても遊びには影響させない
  window.CircusCount = (client, event) => {
    try { const v = client && on() && visitor(); if (v) client.rpc('circus_count', { p_visitor: v, p_event: event, p_source: source }).then(() => {}, () => {}); } catch (e) { /* 数えられないだけ */ }
  };
})();
