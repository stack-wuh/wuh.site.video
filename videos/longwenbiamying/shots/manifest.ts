/* 由 scripts/shots.mjs sync 生成——勿手改；真源 shots-manifest.json（类型化视图） */
export type Transition = 'cut' | 'fade' | 'dipP' | 'dipD';

/** 转场单侧默认帧数（每镜实际帧数以 manifest 的 inFrames/outFrames 为准）：cut 0 / fade 14 / dipP 12 / dipD 12 */
export const TRANSITION_SIDE: Record<Transition, number> = {
  "cut": 0,
  "fade": 14,
  "dipP": 12,
  "dipD": 12
};

export type Manifest = { film: string; fps: number; totalFrames: number; acts: Array<{ act: number; title: string; startFrame: number; endFrame: number }>; shots: Array<{ id: string; act: number; title: string; startFrame: number; durationFrames: number; in: Transition; inFrames: number; out: Transition; outFrames: number; source: string }> };

export const manifest: Manifest = {
  "film": "longwenbiamying",
  "fps": 30,
  "totalFrames": 1800,
  "acts": [
    {
      "act": 1,
      "title": "冷启",
      "startFrame": 0,
      "endFrame": 360
    },
    {
      "act": 2,
      "title": "拆解",
      "startFrame": 360,
      "endFrame": 900
    },
    {
      "act": 3,
      "title": "击中",
      "startFrame": 900,
      "endFrame": 1440
    },
    {
      "act": 4,
      "title": "收束",
      "startFrame": 1440,
      "endFrame": 1800
    }
  ],
  "shots": [
    {
      "id": "s01",
      "act": 1,
      "title": "有一本书，你大概率没听过",
      "startFrame": 0,
      "durationFrames": 90,
      "source": "shots/s01.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s02",
      "act": 1,
      "title": "《龙文鞭影》——四个字都认识，连在一起不知道什么",
      "startFrame": 90,
      "durationFrames": 90,
      "source": "shots/s02.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s03",
      "act": 1,
      "title": "它写在明代，流传了四百年",
      "startFrame": 180,
      "durationFrames": 90,
      "source": "shots/s03.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s04",
      "act": 1,
      "title": "可今天，几乎没人翻它。一本没人翻的书，凭什么值得",
      "startFrame": 270,
      "durationFrames": 90,
      "source": "shots/s04.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 14
    },
    {
      "id": "s05",
      "act": 2,
      "title": "“龙文”，是好马。“鞭影”，是鞭子扬起来的影子",
      "startFrame": 360,
      "durationFrames": 72,
      "source": "shots/s05.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s06",
      "act": 2,
      "title": "好马看见鞭影，不用打，自己就跑。这本书就是那道鞭",
      "startFrame": 432,
      "durationFrames": 72,
      "source": "shots/s06.tsx",
      "in": "dipP",
      "inFrames": 10,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s07",
      "act": 2,
      "title": "它教什么？四字一句，两句一联，上下对仗，还押韵",
      "startFrame": 504,
      "durationFrames": 72,
      "source": "shots/s07.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s08",
      "act": 2,
      "title": "押韵编排，读起来像顺口溜",
      "startFrame": 576,
      "durationFrames": 72,
      "source": "shots/s08.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s09",
      "act": 2,
      "title": "“粗成四字，诲尔童蒙。”——开篇自我介绍，八个字",
      "startFrame": 648,
      "durationFrames": 72,
      "source": "shots/s09.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s10",
      "act": 2,
      "title": "“重华大孝”是舜，“武穆精忠”是岳飞",
      "startFrame": 720,
      "durationFrames": 72,
      "source": "shots/s10.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s11",
      "act": 2,
      "title": "两千来条。经史子集，神话传说，名人轶事，全塞进四",
      "startFrame": 792,
      "durationFrames": 72,
      "source": "shots/s11.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s12",
      "act": 2,
      "title": "它不是《三字经》，不训诫，不讲道理——更像一本典",
      "startFrame": 864,
      "durationFrames": 36,
      "source": "shots/s12.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s13",
      "act": 3,
      "title": "你可能会想——这跟我有什么关系？",
      "startFrame": 900,
      "durationFrames": 72,
      "source": "shots/s13.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s14",
      "act": 3,
      "title": "你挂在嘴边的成语、看过的古装剧、刷到的历史科普—",
      "startFrame": 972,
      "durationFrames": 96,
      "source": "shots/s14.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 10
    },
    {
      "id": "s15",
      "act": 3,
      "title": "四字一句，押韵——为什么？好背。跟今天的口诀、歌",
      "startFrame": 1068,
      "durationFrames": 72,
      "source": "shots/s15.tsx",
      "in": "dipP",
      "inFrames": 10,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s16",
      "act": 3,
      "title": "一个四字方块，挤进一个人物、一段故事、一条道理。",
      "startFrame": 1140,
      "durationFrames": 72,
      "source": "shots/s16.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s17",
      "act": 3,
      "title": "它不是古董。它是一本——中国典故索引",
      "startFrame": 1212,
      "durationFrames": 72,
      "source": "shots/s17.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s18",
      "act": 3,
      "title": "只是索引的方式，特别聪明",
      "startFrame": 1284,
      "durationFrames": 72,
      "source": "shots/s18.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s19",
      "act": 3,
      "title": "有当代出版机构重印此书，定位为“传统文化读本”",
      "startFrame": 1356,
      "durationFrames": 84,
      "source": "shots/s19.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 12
    },
    {
      "id": "s20",
      "act": 4,
      "title": "这本书还在。有重印版。不厚。",
      "startFrame": 1440,
      "durationFrames": 90,
      "source": "shots/s20.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s21",
      "act": 4,
      "title": "下次你在某个典故面前愣住的时候——可以翻翻它",
      "startFrame": 1530,
      "durationFrames": 90,
      "source": "shots/s21.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s22",
      "act": 4,
      "title": "它一直在那儿。只是你没注意过。",
      "startFrame": 1620,
      "durationFrames": 90,
      "source": "shots/s22.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 12
    },
    {
      "id": "s23",
      "act": 4,
      "title": "（无字幕，书名即信息）",
      "startFrame": 1710,
      "durationFrames": 90,
      "source": "shots/s23.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "fade",
      "outFrames": 16
    }
  ]
};
