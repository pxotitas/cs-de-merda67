import { SRGBColorSpace, VideoTexture } from 'three';

const video = document.createElement('video');
video.src = '/video/baldi.mp4';
video.muted = true;
video.loop = true;
video.playsInline = true;
video.preload = 'auto';

export function createScreenTexture(): VideoTexture {
  const texture = new VideoTexture(video);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = false;
  return texture;
}

/** Só toca durante o jogo, pra não gastar vídeo com o menu aberto. */
export function setScreenPlaying(playing: boolean): void {
  if (playing) video.play().catch(() => undefined);
  else video.pause();
}
