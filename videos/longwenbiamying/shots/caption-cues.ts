import { manifest } from './manifest';

/**
 * 字幕（旁白）cue 表 —— 一镜一句，文字取 `storyboard.md` 字幕列原文（不得改写）。
 *
 * 安全窗（motion-spec §2.7 CAP-WINDOW）：`start = inFrames + 12`、`end = durationFrames − outFrames − 12`。
 * 6f 淡入 / 6f 淡出由 `CaptionInk` 负责；本表只给「出现区间的首尾」。
 * s23 没有字幕（书名 / 副标是镜头内屏幕文字，不算旁白字幕）。
 */
export type CaptionTone = 'ink' | 'paper';

export type CaptionCue = {
  /** storyboard.md 字幕列原文 */
  text: string;
  /** 镜内局部帧：首次可见帧 */
  start: number;
  /** 镜内局部帧：最后可见帧 */
  end: number;
  /** 距画面底部像素（纸面 120 / 刻本页 64） */
  bottom: number;
  /** ink = 亮底墨字；paper = 暗底纸白字 */
  tone: CaptionTone;
};

type RawCue = { id: string; text: string; bottom: number; tone: CaptionTone };

/** 12f 避让窗口（§3.4：转场期字幕避让；入场后 12f、出场前 12f 为禁入区） */
const SAFE = 12;

const RAW: RawCue[] = [
  { id: 's01', text: '有一本书，你大概率没听过', bottom: 120, tone: 'paper' },
  { id: 's02', text: '《龙文鞭影》——四个字都认识，连在一起不知道什么意思', bottom: 120, tone: 'paper' },
  { id: 's03', text: '它写在明代，流传了四百年', bottom: 120, tone: 'ink' },
  { id: 's04', text: '可今天，几乎没人翻它。一本没人翻的书，凭什么值得讲？', bottom: 120, tone: 'paper' },
  { id: 's05', text: '“龙文”，是好马。“鞭影”，是鞭子扬起来的影子', bottom: 120, tone: 'ink' },
  { id: 's06', text: '好马看见鞭影，不用打，自己就跑。这本书就是那道鞭影', bottom: 120, tone: 'ink' },
  { id: 's07', text: '它教什么？四字一句，两句一联，上下对仗，还押韵', bottom: 120, tone: 'ink' },
  { id: 's08', text: '押韵编排，读起来像顺口溜', bottom: 120, tone: 'ink' },
  { id: 's09', text: '“粗成四字，诲尔童蒙。”——开篇自我介绍，八个字把体例说完了', bottom: 120, tone: 'ink' },
  { id: 's10', text: '“重华大孝”是舜，“武穆精忠”是岳飞', bottom: 120, tone: 'ink' },
  { id: 's11', text: '两千来条。经史子集，神话传说，名人轶事，全塞进四字格里', bottom: 120, tone: 'ink' },
  { id: 's12', text: '它不是《三字经》，不训诫，不讲道理——更像一本典故速查手册', bottom: 120, tone: 'ink' },
  { id: 's13', text: '你可能会想——这跟我有什么关系？', bottom: 120, tone: 'paper' },
  { id: 's14', text: '你挂在嘴边的成语、看过的古装剧、刷到的历史科普——里面的典故，它早就收完了', bottom: 64, tone: 'ink' },
  { id: 's15', text: '四字一句，押韵——为什么？好背。跟今天的口诀、歌词、洗脑循环，同一个逻辑', bottom: 64, tone: 'ink' },
  { id: 's16', text: '一个四字方块，挤进一个人物、一段故事、一条道理。信息密度，高得吓人', bottom: 64, tone: 'ink' },
  { id: 's17', text: '它不是古董。它是一本——中国典故索引', bottom: 64, tone: 'ink' },
  { id: 's18', text: '只是索引的方式，特别聪明', bottom: 64, tone: 'ink' },
  { id: 's19', text: '有当代出版机构重印此书，定位为“传统文化读本”', bottom: 64, tone: 'paper' },
  { id: 's20', text: '这本书还在。有重印版。不厚。', bottom: 64, tone: 'ink' },
  { id: 's21', text: '下次你在某个典故面前愣住的时候——可以翻翻它', bottom: 120, tone: 'paper' },
  { id: 's22', text: '它一直在那儿。只是你没注意过。', bottom: 120, tone: 'paper' },
];

const byId = new Map(manifest.shots.map((s) => [s.id, s]));

function resolve(raw: RawCue): CaptionCue {
  const shot = byId.get(raw.id);
  if (!shot) throw new Error(`caption-cues: manifest 缺 ${raw.id}`);
  const start = shot.inFrames + SAFE;
  const end = shot.durationFrames - shot.outFrames - SAFE;
  if (end <= start) throw new Error(`caption-cues: ${raw.id} 安全窗为空（${start}..${end}）`);
  return { text: raw.text, start, end, bottom: raw.bottom, tone: raw.tone };
}

/** 每镜至多一句；键 = 镜号（s23 刻意缺席） */
export const CAPTION_CUES: Record<string, CaptionCue> = Object.fromEntries(RAW.map((r) => [r.id, resolve(r)]));

/** 汉字数（不含标点 / 空白 / 拉丁），用于动态字号：≤32 → 40px、33–56 → 36px、>56 → 32px */
export function hanziCount(text: string): number {
  return text.replace(/[^\u4e00-\u9fff]/g, '').length;
}
