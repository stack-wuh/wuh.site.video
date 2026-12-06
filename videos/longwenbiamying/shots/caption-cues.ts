import { manifest } from './manifest';

/**
 * 字幕（旁白）cue 表 v2 —— 38 cue / 41 镜 / 7200f。
 *
 * 真源 `videos/preprod-longwenbiamying/assets/captions-v2.md`（绝对帧窗）。
 * start/end 为**镜内本地帧** = 绝对帧窗 − 镜首帧；每镜最多 2 cue（s14 / s23 各双 cue）。
 * 6f 淡入 / 6f 淡出由 `CaptionInk` 负责；bottom：纸面 120 / 刻本页 64；
 * tone：paper = 暗底纸色字，ink = 亮底墨字。
 */
export type CaptionTone = 'ink' | 'paper';

export type CaptionCue = {
  /** 镜号（与 manifest 一致） */
  id: string;
  /** 同镜内序号（1 起） */
  cue: number;
  /** 文案（storyboard 字幕列原文） */
  text: string;
  /** 镜内局部帧：首次可见帧 */
  start: number;
  /** 镜内局部帧：最后可见帧 */
  end: number;
  /** 距画面底部像素 */
  bottom: number;
  /** ink = 亮底墨字；paper = 暗底纸白字 */
  tone: CaptionTone;
};

const CUES: CaptionCue[] = [
  // s01
  { id: 's01', cue: 1, text: '有一本书，大概率没听过', start: 26, end: 96, bottom: 120, tone: 'paper' },
  // s02
  { id: 's02', cue: 1, text: '四个字都认识，连起来不知道什么意思', start: 24, end: 126, bottom: 120, tone: 'paper' },
  // s03
  { id: 's03', cue: 1, text: '它写在明代，流传了四百年', start: 24, end: 126, bottom: 120, tone: 'ink' },
  // s04
  { id: 's04', cue: 1, text: '可今天，几乎没人翻它', start: 24, end: 168, bottom: 120, tone: 'paper' },
  // s05
  { id: 's05', cue: 1, text: '一本没人翻的书，凭什么值得讲', start: 12, end: 138, bottom: 120, tone: 'paper' },
  // s06
  { id: 's06', cue: 1, text: '它被归过档，然后没人再借', start: 12, end: 138, bottom: 120, tone: 'ink' },
  // s07
  { id: 's07', cue: 1, text: '没人需要它的时候，它也在', start: 12, end: 126, bottom: 120, tone: 'paper' },
  // s09
  { id: 's09', cue: 1, text: '“龙文”，是好马。“鞭影”，是鞭子的影子', start: 26, end: 158, bottom: 120, tone: 'ink' },
  // s10
  { id: 's10', cue: 1, text: '好马看见鞭影，不用打就跑。这本书，就是那道鞭影', start: 22, end: 158, bottom: 120, tone: 'ink' },
  // s11
  { id: 's11', cue: 1, text: '它教什么？四字一句，两句一联，上下对仗', start: 22, end: 183, bottom: 64, tone: 'ink' },
  // s12
  { id: 's12', cue: 1, text: '还押韵。读起来像顺口溜', start: 12, end: 138, bottom: 64, tone: 'ink' },
  // s13
  { id: 's13', cue: 1, text: '“粗成四字，诲尔童蒙。”开篇第一句', start: 12, end: 138, bottom: 64, tone: 'ink' },
  // s14
  { id: 's14', cue: 1, text: '“重华大孝”是舜，“武穆精忠”是岳飞', start: 12, end: 143, bottom: 64, tone: 'ink' },
  { id: 's14', cue: 2, text: '每一句背后，一个典故', start: 155, end: 246, bottom: 64, tone: 'ink' },
  // s15
  { id: 's15', cue: 1, text: '两千来条。经史子集，神话传说，名人轶事，全塞进四字格里', start: 24, end: 186, bottom: 120, tone: 'ink' },
  // s16
  { id: 's16', cue: 1, text: '它比《三字经》难', start: 24, end: 108, bottom: 120, tone: 'ink' },
  // s17
  { id: 's17', cue: 1, text: '不训诫，不讲道理', start: 12, end: 153, bottom: 120, tone: 'ink' },
  // s18
  { id: 's18', cue: 1, text: '更像一本——典故速查手册', start: 12, end: 126, bottom: 120, tone: 'ink' },
  // s20
  { id: 's20', cue: 1, text: '你可能会想——这跟我有什么关系', start: 26, end: 138, bottom: 120, tone: 'paper' },
  // s21
  { id: 's21', cue: 1, text: '四字背后，是一个人的一生', start: 12, end: 138, bottom: 120, tone: 'ink' },
  // s22
  { id: 's22', cue: 1, text: '四个字，也是一个人的一生', start: 12, end: 143, bottom: 120, tone: 'ink' },
  // s23
  { id: 's23', cue: 1, text: '你挂在嘴边的成语，看过的古装剧', start: 22, end: 129, bottom: 120, tone: 'ink' },
  { id: 's23', cue: 2, text: '刷到的历史科普——里面的典故，它早就收完了', start: 141, end: 278, bottom: 120, tone: 'ink' },
  // s24
  { id: 's24', cue: 1, text: '好背。跟口诀、歌词，同一个逻辑', start: 22, end: 168, bottom: 120, tone: 'ink' },
  // s25
  { id: 's25', cue: 1, text: '一个方块，一个人物，一条道理', start: 12, end: 156, bottom: 120, tone: 'ink' },
  // s26
  { id: 's26', cue: 1, text: '它不是古董，是一本中国典故索引', start: 24, end: 228, bottom: 120, tone: 'ink' },
  // s27
  { id: 's27', cue: 1, text: '只是索引的方式，特别聪明', start: 12, end: 186, bottom: 120, tone: 'ink' },
  // s28
  { id: 's28', cue: 1, text: '有出版社重印了它，叫传统文化读本', start: 24, end: 216, bottom: 120, tone: 'paper' },
  // s29
  { id: 's29', cue: 1, text: '它还在。重印版不厚', start: 26, end: 156, bottom: 120, tone: 'ink' },
  // s30
  { id: 's30', cue: 1, text: '下次在某个典故面前愣住的时候——可以翻翻它', start: 24, end: 198, bottom: 120, tone: 'paper' },
  // s31
  { id: 's31', cue: 1, text: '搜它的句子，联想词是空的', start: 12, end: 138, bottom: 120, tone: 'ink' },
  // s32
  { id: 's32', cue: 1, text: '搜《三字经》，联想词是满的', start: 12, end: 138, bottom: 120, tone: 'ink' },
  // s33
  { id: 's33', cue: 1, text: '搜到的，全是三分钟讲完', start: 12, end: 138, bottom: 120, tone: 'ink' },
  // s34
  { id: 's34', cue: 1, text: '你知道它存在，可你没读过', start: 12, end: 126, bottom: 120, tone: 'paper' },
  // s35
  { id: 's35', cue: 1, text: '它不厚。只是你一直没翻开', start: 24, end: 126, bottom: 120, tone: 'ink' },
  // s37
  { id: 's37', cue: 1, text: '它一直在那儿，只是你没注意过', start: 26, end: 216, bottom: 120, tone: 'ink' },
  // s39
  { id: 's39', cue: 1, text: '翻开，还是四字一句，两句一联', start: 24, end: 153, bottom: 120, tone: 'ink' },
  // s40
  { id: 's40', cue: 1, text: '合上。它还在等下一个读者', start: 12, end: 141, bottom: 120, tone: 'paper' },
];

/** 镜号 → cue 列表（同镜内按 start 升序） */
export const CAPTION_CUES: Record<string, CaptionCue[]> = CUES.reduce<Record<string, CaptionCue[]>>((acc, cue) => {
  (acc[cue.id] ??= []).push(cue);
  return acc;
}, {});

/** 汉字数（不含标点 / 空白 / 拉丁），用于动态字号：≤32 → 40px、33–56 → 36px、>56 → 32px */
export function hanziCount(text: string): number {
  return text.replace(/[^\u4e00-\u9fff]/g, '').length;
}
