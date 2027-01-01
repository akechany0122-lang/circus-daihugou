/* 困った時のための備え：読み込めない時・止まった時の画面、名前と写真の確認。ルールや進行には触れない。 */
(function () {
  // 端末の記録が使えない設定のブラウザでも、その場かぎりの記録で遊べるようにする
  try { const k = 'cc_try'; localStorage.setItem(k, '1'); localStorage.removeItem(k); } catch (e) {
    const box = new Map();
    const memory = { getItem: (k) => box.has(String(k)) ? box.get(String(k)) : null, setItem: (k, v) => { box.set(String(k), String(v)); }, removeItem: (k) => { box.delete(String(k)); }, clear: () => box.clear(), key: (i) => [...box.keys()][i] || null, get length() { return box.size; } };
    try { Object.defineProperty(window, 'localStorage', { value: memory, configurable: true }); } catch (x) { /* 変えられない端末では、そのまま進む */ }
  }

  /* ---------- 止まった時・読み込めない時の画面 ---------- */
  const TROUBLE = {
    load: ['読み込めませんでした', '通信状況を確かめて、\nもう一度お試しください。'],
    stop: ['画面が止まってしまいました', 'お手数ですが、もう一度読み込んでください。\n名前やチップの記録は残っています。']
  };
  const trouble = (kind) => {
    if (document.querySelector('.cc-trouble')) return;
    const [title, words] = TROUBLE[kind], d = document.createElement('div');
    d.className = 'cc-trouble'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', title);
    d.innerHTML = '<div><h3></h3><p></p><button type="button">もう一度読み込む</button></div>';
    d.querySelector('h3').textContent = title; d.querySelector('p').textContent = words;
    d.querySelector('button').onclick = () => location.reload();
    document.body.appendChild(d); d.querySelector('button').focus();
  };
  const started = () => { const r = document.getElementById('root'); return !!r && r.childElementCount > 0; };
  // ゲームに欠かせない部品が届かなかった（広告の部品は、止められていても遊べるので数えない）
  let missing = false;
  window.addEventListener('error', (e) => {
    const t = e.target;
    if (!t || t.tagName !== 'SCRIPT' || !t.src || !t.src.startsWith(location.origin) || /\/ads\.js/.test(t.src)) return;
    missing = true;
  }, true);
  window.addEventListener('load', () => setTimeout(() => { if (!started()) trouble(missing ? 'load' : 'stop'); }, missing ? 0 : 4000));
  setTimeout(() => { if (document.body && !started()) trouble('load'); }, 45000);
  window.CircusTrouble = { show: trouble };

  /* ---------- 名前と写真 ---------- */
  // ひらがなにそろえ、間にはさんだ記号や空白を取ってから調べる。サーバーの circus_name_ok と同じ言葉にそろえること
  const plain = (s) => String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/[^0-9a-zぁ-ゖー一-龠々]/g, '');
  const BAD = /ちんこ|ちんぽ|まんこ|せっくす|おなにー|ふぇら(?!ー?り)|れいぷ|強姦|中出し|死ね|氏ね|殺す|ころすぞ|自殺しろ|きちがい|基地外|池沼|がいじ(?!ん|ゅ)|ちょんこ|土人(?!形)|穢多|非人(?!間|道)|fuck|nigger|nigga|penis|vagina|hitler|ひとらー|なちす|https?|[0-9]{9}/;
  const NAME = 'オーナー';
  const okName = (s) => !BAD.test(plain(s)) && !/[@＠]|[.．](?:com|net|jp)/i.test(s);
  const cleanName = (s) => { const n = String(s == null ? '' : s).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim().slice(0, 10); return n && okName(n) ? n : NAME; };
  const CARD = /^(?:10|[2-9AJQK])image\.webp$|^joker\.webp$/, PHOTO = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]{1,60000}$/;
  // ほかの人から届いたアイコン。カードの絵か、小さな写真だけを通す。知らない人どうしの対戦では、写真を使わない
  const cleanFace = (a, photo) => typeof a === 'string' && (CARD.test(a) || (photo && PHOTO.test(a))) ? a : 'joker.webp';
  window.CircusSafe = { okName, cleanName, cleanFace, players: (list, photo) => (Array.isArray(list) ? list : []).slice(0, 4).map((p) => !p || /^cpu/.test(p.id || '') || p.id === 'local' ? p : { ...p, name: cleanName(p.name), avatar: cleanFace(p.avatar, photo) }) };
})();
