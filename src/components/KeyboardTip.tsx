/** The spelling on a keyboard and the pinyin a learner reads are deliberately separate. */
export default function KeyboardTip() {
  return (
    <div lang="en">
      <strong>Keyboard Tip</strong>
      <p>To type <b>ü</b> on a Pinyin keyboard, use <b>v</b>.</p>
      {KEYBOARD_EXAMPLES.map(([word, reading, keys]) => (
        <div key={word}><span lang="zh-CN">{word}</span> · <span lang="zh-Latn-pinyin">{reading}</span> → <b>{keys}</b></div>
      ))}
      <p>After j, q, x and y, write u as in ju, qu, xu and yu.</p>
    </div>
  );
}

export const KEYBOARD_EXAMPLES = [
  ['旅游', 'lǚyóu', 'lvyou'], ['绿色', 'lǜsè', 'lvse'], ['女儿', "nǚ'ér", 'nver'],
] as const;
