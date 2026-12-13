/* Species off Hualien. Shares are rough estimates of how often each appears when a trip sees anything.
   Sperm whales: 24 of 163 July 2026 trips (press report), over 6% of trips in 2022; other months estimated. */
window.SPECIES = [
  { id: 'spinner', en: 'Spinner dolphin', zh: '飛旋海豚', share: 0.40, rare: false,
    fact: 'The most common species off Hualien. Famous for leaping and spinning in the air.', zfact: '花蓮最常見的鯨豚，以跳出水面旋轉聞名。' },
  { id: 'spotted', en: 'Pantropical spotted dolphin', zh: '熱帶斑海豚', share: 0.20, rare: false,
    fact: 'Often travels with spinner dolphins. Spots appear as they grow older.', zfact: '常和飛旋海豚一起出現，年紀越大身上斑點越多。' },
  { id: 'risso', en: "Risso's dolphin", zh: '花紋海豚', share: 0.10, rare: false,
    fact: 'Covered in white scratch marks, with no beak and a round head.', zfact: '全身布滿白色刮痕，沒有嘴喙，頭是圓的。' },
  { id: 'fraser', en: "Fraser's dolphin", zh: '弗氏海豚', share: 0.08, rare: false,
    fact: 'Short beak, small fins and a dark stripe from eye to tail. Swims in large, fast groups.', zfact: '嘴喙短、鰭小，眼睛到尾巴有一條深色帶，常成大群快速游動。' },
  { id: 'bottlenose', en: 'Common bottlenose dolphin', zh: '瓶鼻海豚', share: 0.08, rare: false,
    fact: 'The species most people picture when they think of a dolphin.', zfact: '大多數人想到「海豚」時腦中的樣子。' },
  { id: 'roughtooth', en: 'Rough-toothed dolphin', zh: '糙齒海豚', share: 0.04, rare: false,
    fact: 'Long sloping forehead with no clear melon. Often skims along the surface.', zfact: '額頭長而傾斜，常貼著海面滑行。' },
  { id: 'pilot', en: 'Short-finned pilot whale', zh: '短肢領航鯨', share: 0.04, rare: true,
    fact: 'A large black dolphin with a round head that lives in tight family groups.', zfact: '黑色的大型海豚，頭圓圓的，以緊密的家族群生活。' },
  { id: 'melon', en: 'Melon-headed whale', zh: '瓜頭鯨', share: 0.03, rare: true,
    fact: 'Despite the name it is a dolphin. Groups can be over a hundred animals.', zfact: '名字叫鯨，其實是海豚，一群可以超過一百隻。' },
  { id: 'falsekiller', en: 'False killer whale', zh: '偽虎鯨', share: 0.03, rare: true,
    fact: 'Rare and protected in Taiwan. Seen off Hualien in August 2026.', zfact: '台灣的珍貴稀有保育類，2026 年 8 月曾在花蓮海域出現。' },
  { id: 'sperm', en: 'Sperm whale', zh: '抹香鯨', share: 0, rare: true,
    fact: 'The giant of the deep. Most often met in summer.', zfact: '深海的巨人，夏天最常遇到。',
    monthly: { 5: 0.04, 6: 0.08, 7: 0.15, 8: 0.08, 9: 0.04 } }
];
