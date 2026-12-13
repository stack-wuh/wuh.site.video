import type { FC } from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { INTRO } from '../../brand/ident/identity';
import { manifest } from './shots/manifest';

/**
 * 声音层：全片 BGM（`public/longwenbiamying/bgm/bgm-v3.mp3`，220.000s / −18.0 LUFS 母带）。
 * 2026-12-13 导演删掉「鞭影」三镜（s09/s10/s37 旧号，−600f）：正片 7200f→6600f，
 * 母带按新幕界在安静点剪掉 12s（旧 40.5–52.5s，Act2 开）与 8s（旧 200.5–208.5s，Act4 尾），
 * 全片 6600f/220s 正好覆盖，无需 loop；片头 120f / 片尾 180f 不铺 BGM。
 *
 * 2026-11-29 Lead 决定（CI 出片收口）：CI 的 assemble 会渲染 `LongwenbiamyingAudio` 成 wav 再 mux 进成片，
 * 因此把 BGM 挂进 composition，CI 出片即带音轨；**不要再外部 mux 一遍**（会叠两遍音频）。
 * BGM 已按 −18 LUFS 母带，`volume={1}` 即可，不加增益/限幅。
 *
 * 旁白已按用户指示取消（无配音版本），SFX 未做；如后续加旁白，回到这里扩展即可。
 */
/** 片头（120f）不铺 BGM；正片 6600f 起 BGM，片尾 180f 留白收尾 */
export const LongwenbiamyingAudio: FC = () => (
  <AbsoluteFill>
    <Sequence from={INTRO} durationInFrames={manifest.totalFrames}>
      <Audio src={staticFile('longwenbiamying/bgm/bgm-v3.mp3')} volume={1} />
    </Sequence>
  </AbsoluteFill>
);
