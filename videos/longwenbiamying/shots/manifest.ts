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
  "totalFrames": 6600,
  "acts": [
    {
      "act": 1,
      "title": "冷启",
      "startFrame": 0,
      "endFrame": 1200
    },
    {
      "act": 2,
      "title": "拆解",
      "startFrame": 1200,
      "endFrame": 2790
    },
    {
      "act": 3,
      "title": "典故",
      "startFrame": 2790,
      "endFrame": 4785
    },
    {
      "act": 4,
      "title": "失语",
      "startFrame": 4785,
      "endFrame": 5895
    },
    {
      "act": 5,
      "title": "收束",
      "startFrame": 5895,
      "endFrame": 6600
    }
  ],
  "shots": [
    {
      "id": "s01",
      "act": 1,
      "title": "有一本书，大概率没听过",
      "startFrame": 0,
      "durationFrames": 120,
      "source": "shots/s01.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s02",
      "act": 1,
      "title": "四个字都认识，连起来不知道什么意思",
      "startFrame": 120,
      "durationFrames": 150,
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
      "startFrame": 270,
      "durationFrames": 150,
      "source": "shots/s03.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s04",
      "act": 1,
      "title": "可今天，几乎没人翻它",
      "startFrame": 420,
      "durationFrames": 180,
      "source": "shots/s04.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s05",
      "act": 1,
      "title": "一本没人翻的书，凭什么值得讲",
      "startFrame": 600,
      "durationFrames": 150,
      "source": "shots/s05.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s06",
      "act": 1,
      "title": "它被归过档，然后没人再借",
      "startFrame": 750,
      "durationFrames": 150,
      "source": "shots/s06.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s07",
      "act": 1,
      "title": "没人需要它的时候，它也在",
      "startFrame": 900,
      "durationFrames": 150,
      "source": "shots/s07.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s08",
      "act": 1,
      "title": "Act1·镜8",
      "startFrame": 1050,
      "durationFrames": 150,
      "source": "shots/s08.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 14
    },
    {
      "id": "s09",
      "act": 2,
      "title": "它教什么？四字一句，两句一联，上下对仗",
      "startFrame": 1200,
      "durationFrames": 195,
      "source": "shots/s09.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s10",
      "act": 2,
      "title": "还押韵。读起来像顺口溜",
      "startFrame": 1395,
      "durationFrames": 150,
      "source": "shots/s10.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s11",
      "act": 2,
      "title": "“粗成四字，诲尔童蒙。”开篇第一句",
      "startFrame": 1545,
      "durationFrames": 150,
      "source": "shots/s11.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s12",
      "act": 2,
      "title": "“重华大孝”是舜，“武穆精忠”是岳飞每一句背后，",
      "startFrame": 1695,
      "durationFrames": 270,
      "source": "shots/s12.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s13",
      "act": 2,
      "title": "两千来条。经史子集，神话传说，名人轶事，全塞进四",
      "startFrame": 1965,
      "durationFrames": 210,
      "source": "shots/s13.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s14",
      "act": 2,
      "title": "它比《三字经》难",
      "startFrame": 2175,
      "durationFrames": 120,
      "source": "shots/s14.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s15",
      "act": 2,
      "title": "不训诫，不讲道理",
      "startFrame": 2295,
      "durationFrames": 165,
      "source": "shots/s15.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s16",
      "act": 2,
      "title": "更像一本——典故速查手册",
      "startFrame": 2460,
      "durationFrames": 150,
      "source": "shots/s16.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s17",
      "act": 2,
      "title": "Act2·镜17",
      "startFrame": 2610,
      "durationFrames": 180,
      "source": "shots/s17.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 14
    },
    {
      "id": "s18",
      "act": 3,
      "title": "你可能会想——这跟我有什么关系",
      "startFrame": 2790,
      "durationFrames": 150,
      "source": "shots/s18.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s19",
      "act": 3,
      "title": "四字背后，是一个人的一生",
      "startFrame": 2940,
      "durationFrames": 150,
      "source": "shots/s19.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s20",
      "act": 3,
      "title": "四个字，也是一个人的一生",
      "startFrame": 3090,
      "durationFrames": 165,
      "source": "shots/s20.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipD",
      "outFrames": 10
    },
    {
      "id": "s21",
      "act": 3,
      "title": "你挂在嘴边的成语，看过的古装剧刷到的历史科普——",
      "startFrame": 3255,
      "durationFrames": 300,
      "source": "shots/s21.tsx",
      "in": "dipD",
      "inFrames": 10,
      "out": "dipP",
      "outFrames": 10
    },
    {
      "id": "s22",
      "act": 3,
      "title": "好背。跟口诀、歌词，同一个逻辑",
      "startFrame": 3555,
      "durationFrames": 180,
      "source": "shots/s22.tsx",
      "in": "dipP",
      "inFrames": 10,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s23",
      "act": 3,
      "title": "一个方块，一个人物，一条道理",
      "startFrame": 3735,
      "durationFrames": 180,
      "source": "shots/s23.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s24",
      "act": 3,
      "title": "它不是古董，是一本中国典故索引",
      "startFrame": 3915,
      "durationFrames": 240,
      "source": "shots/s24.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s25",
      "act": 3,
      "title": "只是索引的方式，特别聪明",
      "startFrame": 4155,
      "durationFrames": 210,
      "source": "shots/s25.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s26",
      "act": 3,
      "title": "有出版社重印了它，叫传统文化读本",
      "startFrame": 4365,
      "durationFrames": 240,
      "source": "shots/s26.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 12
    },
    {
      "id": "s27",
      "act": 3,
      "title": "它还在。重印版不厚",
      "startFrame": 4605,
      "durationFrames": 180,
      "source": "shots/s27.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s28",
      "act": 4,
      "title": "下次在某个典故面前愣住的时候——可以翻翻它",
      "startFrame": 4785,
      "durationFrames": 210,
      "source": "shots/s28.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s29",
      "act": 4,
      "title": "搜它的句子，联想词是空的",
      "startFrame": 4995,
      "durationFrames": 150,
      "source": "shots/s29.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s30",
      "act": 4,
      "title": "搜《三字经》，联想词是满的",
      "startFrame": 5145,
      "durationFrames": 150,
      "source": "shots/s30.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s31",
      "act": 4,
      "title": "搜到的，全是三分钟讲完",
      "startFrame": 5295,
      "durationFrames": 150,
      "source": "shots/s31.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s32",
      "act": 4,
      "title": "你知道它存在，可你没读过",
      "startFrame": 5445,
      "durationFrames": 150,
      "source": "shots/s32.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s33",
      "act": 4,
      "title": "它不厚。只是你一直没翻开",
      "startFrame": 5595,
      "durationFrames": 150,
      "source": "shots/s33.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s34",
      "act": 4,
      "title": "Act4·镜34",
      "startFrame": 5745,
      "durationFrames": 150,
      "source": "shots/s34.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 14
    },
    {
      "id": "s35",
      "act": 5,
      "title": "（无字幕，书名+副标即信息）",
      "startFrame": 5895,
      "durationFrames": 180,
      "source": "shots/s35.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s36",
      "act": 5,
      "title": "翻开，还是四字一句，两句一联",
      "startFrame": 6075,
      "durationFrames": 165,
      "source": "shots/s36.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s37",
      "act": 5,
      "title": "合上。它还在等下一个读者",
      "startFrame": 6240,
      "durationFrames": 165,
      "source": "shots/s37.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s38",
      "act": 5,
      "title": "Act5·镜38",
      "startFrame": 6405,
      "durationFrames": 195,
      "source": "shots/s38.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 16
    }
  ]
};
