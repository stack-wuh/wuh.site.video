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
  "totalFrames": 7200,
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
      "endFrame": 3150
    },
    {
      "act": 3,
      "title": "典故",
      "startFrame": 3150,
      "endFrame": 5145
    },
    {
      "act": 4,
      "title": "失语",
      "startFrame": 5145,
      "endFrame": 6495
    },
    {
      "act": 5,
      "title": "收束",
      "startFrame": 6495,
      "endFrame": 7200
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
      "title": "“龙文”，是好马。“鞭影”，是鞭子的影子",
      "startFrame": 1200,
      "durationFrames": 180,
      "source": "shots/s09.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "dipP",
      "outFrames": 10
    },
    {
      "id": "s10",
      "act": 2,
      "title": "好马看见鞭影，不用打就跑。这本书，就是那道鞭影",
      "startFrame": 1380,
      "durationFrames": 180,
      "source": "shots/s10.tsx",
      "in": "dipP",
      "inFrames": 10,
      "out": "dipP",
      "outFrames": 10
    },
    {
      "id": "s11",
      "act": 2,
      "title": "它教什么？四字一句，两句一联，上下对仗",
      "startFrame": 1560,
      "durationFrames": 195,
      "source": "shots/s11.tsx",
      "in": "dipP",
      "inFrames": 10,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s12",
      "act": 2,
      "title": "还押韵。读起来像顺口溜",
      "startFrame": 1755,
      "durationFrames": 150,
      "source": "shots/s12.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s13",
      "act": 2,
      "title": "“粗成四字，诲尔童蒙。”开篇第一句",
      "startFrame": 1905,
      "durationFrames": 150,
      "source": "shots/s13.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s14",
      "act": 2,
      "title": "“重华大孝”是舜，“武穆精忠”是岳飞每一句背后，",
      "startFrame": 2055,
      "durationFrames": 270,
      "source": "shots/s14.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s15",
      "act": 2,
      "title": "两千来条。经史子集，神话传说，名人轶事，全塞进四",
      "startFrame": 2325,
      "durationFrames": 210,
      "source": "shots/s15.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s16",
      "act": 2,
      "title": "它比《三字经》难",
      "startFrame": 2535,
      "durationFrames": 120,
      "source": "shots/s16.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s17",
      "act": 2,
      "title": "不训诫，不讲道理",
      "startFrame": 2655,
      "durationFrames": 165,
      "source": "shots/s17.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s18",
      "act": 2,
      "title": "更像一本——典故速查手册",
      "startFrame": 2820,
      "durationFrames": 150,
      "source": "shots/s18.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s19",
      "act": 2,
      "title": "Act2·镜19",
      "startFrame": 2970,
      "durationFrames": 180,
      "source": "shots/s19.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 14
    },
    {
      "id": "s20",
      "act": 3,
      "title": "你可能会想——这跟我有什么关系",
      "startFrame": 3150,
      "durationFrames": 150,
      "source": "shots/s20.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s21",
      "act": 3,
      "title": "四字背后，是一个人的一生",
      "startFrame": 3300,
      "durationFrames": 150,
      "source": "shots/s21.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s22",
      "act": 3,
      "title": "四个字，也是一个人的一生",
      "startFrame": 3450,
      "durationFrames": 165,
      "source": "shots/s22.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipD",
      "outFrames": 10
    },
    {
      "id": "s23",
      "act": 3,
      "title": "你挂在嘴边的成语，看过的古装剧刷到的历史科普——",
      "startFrame": 3615,
      "durationFrames": 300,
      "source": "shots/s23.tsx",
      "in": "dipD",
      "inFrames": 10,
      "out": "dipP",
      "outFrames": 10
    },
    {
      "id": "s24",
      "act": 3,
      "title": "好背。跟口诀、歌词，同一个逻辑",
      "startFrame": 3915,
      "durationFrames": 180,
      "source": "shots/s24.tsx",
      "in": "dipP",
      "inFrames": 10,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s25",
      "act": 3,
      "title": "一个方块，一个人物，一条道理",
      "startFrame": 4095,
      "durationFrames": 180,
      "source": "shots/s25.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s26",
      "act": 3,
      "title": "它不是古董，是一本中国典故索引",
      "startFrame": 4275,
      "durationFrames": 240,
      "source": "shots/s26.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s27",
      "act": 3,
      "title": "只是索引的方式，特别聪明",
      "startFrame": 4515,
      "durationFrames": 210,
      "source": "shots/s27.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s28",
      "act": 3,
      "title": "有出版社重印了它，叫传统文化读本",
      "startFrame": 4725,
      "durationFrames": 240,
      "source": "shots/s28.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 12
    },
    {
      "id": "s29",
      "act": 3,
      "title": "它还在。重印版不厚",
      "startFrame": 4965,
      "durationFrames": 180,
      "source": "shots/s29.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "dipP",
      "outFrames": 12
    },
    {
      "id": "s30",
      "act": 4,
      "title": "下次在某个典故面前愣住的时候——可以翻翻它",
      "startFrame": 5145,
      "durationFrames": 210,
      "source": "shots/s30.tsx",
      "in": "dipP",
      "inFrames": 12,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s31",
      "act": 4,
      "title": "搜它的句子，联想词是空的",
      "startFrame": 5355,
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
      "title": "搜《三字经》，联想词是满的",
      "startFrame": 5505,
      "durationFrames": 150,
      "source": "shots/s32.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s33",
      "act": 4,
      "title": "搜到的，全是三分钟讲完",
      "startFrame": 5655,
      "durationFrames": 150,
      "source": "shots/s33.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s34",
      "act": 4,
      "title": "你知道它存在，可你没读过",
      "startFrame": 5805,
      "durationFrames": 150,
      "source": "shots/s34.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s35",
      "act": 4,
      "title": "它不厚。只是你一直没翻开",
      "startFrame": 5955,
      "durationFrames": 150,
      "source": "shots/s35.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s36",
      "act": 4,
      "title": "Act4·镜36",
      "startFrame": 6105,
      "durationFrames": 150,
      "source": "shots/s36.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 14
    },
    {
      "id": "s37",
      "act": 4,
      "title": "它一直在那儿，只是你没注意过",
      "startFrame": 6255,
      "durationFrames": 240,
      "source": "shots/s37.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "fade",
      "outFrames": 12
    },
    {
      "id": "s38",
      "act": 5,
      "title": "（无字幕，书名+副标即信息）",
      "startFrame": 6495,
      "durationFrames": 180,
      "source": "shots/s38.tsx",
      "in": "fade",
      "inFrames": 14,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s39",
      "act": 5,
      "title": "翻开，还是四字一句，两句一联",
      "startFrame": 6675,
      "durationFrames": 165,
      "source": "shots/s39.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "cut",
      "outFrames": 0
    },
    {
      "id": "s40",
      "act": 5,
      "title": "合上。它还在等下一个读者",
      "startFrame": 6840,
      "durationFrames": 165,
      "source": "shots/s40.tsx",
      "in": "cut",
      "inFrames": 0,
      "out": "dipD",
      "outFrames": 12
    },
    {
      "id": "s41",
      "act": 5,
      "title": "Act5·镜41",
      "startFrame": 7005,
      "durationFrames": 195,
      "source": "shots/s41.tsx",
      "in": "dipD",
      "inFrames": 12,
      "out": "fade",
      "outFrames": 16
    }
  ]
};
