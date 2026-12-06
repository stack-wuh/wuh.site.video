import type { FC } from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';

/**
 * 声音层：全片 BGM（mix 流产物 `public/longwenbiamying/bgm/bgm-v1.wav`，60.000s / −18 LUFS 母带）。
 *
 * 2026-11-29 Lead 决定（CI 出片收口）：CI 的 assemble 会渲染 `LongwenbiamyingAudio` 成 wav 再 mux 进成片，
 * 因此把 BGM 挂进 composition，CI 出片即带音轨；**不要再外部 mux 一遍**（会叠两遍音频）。
 * BGM 已按 −18 LUFS 母带，`volume={1}` 即可，不加增益/限幅。
 *
 * 旁白已按用户指示取消（无配音版本），SFX 未做；如后续加旁白，回到这里扩展即可。
 */
export const LongwenbiamyingAudio: FC = () => (
  <AbsoluteFill>
    <Audio src={staticFile('longwenbiamying/bgm/bgm-v1.wav')} volume={1} />
  </AbsoluteFill>
);
