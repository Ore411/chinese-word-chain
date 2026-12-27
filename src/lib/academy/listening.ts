// Each contrast is audible in the recorded words and visible in the example characters.
export const listening = [
  { target: '学生', options: ['学习','学生','老师'], clue: 'The second syllable begins with sh.', why: '学 is about learning. 学生 is a person who studies. 学习 means to study.' },
  { target: '家人', options: ['家人','国家','朋友'], clue: 'Listen for jiā first and rén at the end.', why: '家 can mean home or family. 人 means person. Together they mean a family member.' },
  { target: '耳机', options: ['飞机','女儿','耳机'], clue: 'Listen for ěr before jī.', why: '耳 means ear. 机 suggests a device. Compare 飞机, an aircraft, with 飞 for flying.' },
  { target: '银行', options: ['音乐','银行','中国'], clue: 'Both 银 and 音 sound like yin. Listen for háng.', why: '银 means silver. In 银行, 行 is háng. In 旅行 (lǚxíng, to travel) the same character is xíng.' },
  { target: '乐队', options: ['乐队','音乐','快乐'], clue: 'Listen for yuè at the start.', why: '乐 sounds like yuè in 乐队 (band) and 音乐 (music). In 快乐 (happy), it sounds like lè.' },
] as const;
