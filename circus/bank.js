/* チップの決まりごと。計算と保存はサーバー（Supabase の circus_* 関数）が行い、ここには画面に出す数だけを置く。
   数を変えるときは、サーバー側の関数も同じ数に直すこと。 */
(function () {
  const TIMES = [22, 12, 6, 0]; // 賭けた数の何倍か（10倍した数）：大富豪・富豪・貧民・大貧民
  window.CircusBank = {
    ONLINE: 100,                      // オンライン対戦の参加料
    STAKES: [0, 100, 300, 500, 1000], // 友だちと遊ぶときの賭け
    LOAN: 500, REPAY: 600,            // JOKERの貸し場
    prize: (stake, i) => stake * TIMES[i] / 10,
    cpuPrize: [20, 10, 5, 0],
    saved() { try { return JSON.parse(localStorage.getItem('cc_purse')); } catch (e) { return null; } },
    save(p) { try { localStorage.setItem('cc_purse', JSON.stringify(p)); } catch (e) { /* 保存できなくても遊べる */ } },
    // 戦績。この端末の中だけに残す { cpu: { 大富豪: 3, … }, friend: {…}, online: {…} }
    record() { try { return JSON.parse(localStorage.getItem('cc_record')) || {}; } catch (e) { return {}; } },
    addRecord(kind, title) {
      const r = this.record(); r[kind] = r[kind] || {}; r[kind][title] = (r[kind][title] || 0) + 1;
      try { localStorage.setItem('cc_record', JSON.stringify(r)); } catch (e) { /* 保存できなくても遊べる */ }
      return r;
    },
    // 貸し場のJOKERのせりふ
    say(p, done) {
      if (done === 'borrow') return '500枚、貸したよ。名前に付いた印は、\nほかの人にも見えるからね。';
      if (done === 'repay') return '600枚、受け取ったよ。\n印を1つ、消しておこう。';
      if (!p) return 'いまは記録を読みこめないようだ。\n少し待ってから、またおいで。';
      if (p.chips < 100) return 'チップが足りないようだねえ。\n500枚貸すよ。印を消すには、600枚返しておくれ。';
      if (p.marks > 0 && p.chips >= 600) return '返しに来たのかい？\n600枚で、印を1つ消してあげよう。';
      if (p.marks > 0) return 'あせらなくていいさ。\n600枚たまったら、返しにおいで。';
      return 'チップは、まだ足りているね。\n100枚より少なくなったら、貸してあげよう。';
    }
  };
})();
