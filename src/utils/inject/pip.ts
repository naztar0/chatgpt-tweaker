/**
 * Copyright (c) 2026 Nazar Taran
 * All rights reserved.
 *
 * This source code is provided for reference and review only.
 * Copying, modifying, or distributing this code without permission is prohibited.
 */

const loadImage = async (src: string) => {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = 'anonymous'; // needed if the server sends CORS headers
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });
};

const draw = (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, img: HTMLImageElement) => {
  const cw = canvas.width, ch = canvas.height;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, cw, ch);

  const iw = img.naturalWidth, ih = img.naturalHeight;
  const scale = Math.min(cw / iw, ch / ih);
  const w = Math.floor(iw * scale);
  const h = Math.floor(ih * scale);
  const x = Math.floor((cw - w) / 2);
  const y = Math.floor((ch - h) / 2);
  ctx.drawImage(img, x, y, w, h);

  return requestAnimationFrame(() => draw(canvas, ctx, img));
};

export const openImageInPIP = async (
  url: string, canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, video: HTMLVideoElement,
) => {
  const img = await loadImage(url);

  canvas.width = 800;
  canvas.height = Math.round(800 * (img.naturalHeight / img.naturalWidth));

  const rafId = draw(canvas, ctx, img);
  const stream = canvas.captureStream(1);

  stream.getVideoTracks()[0]?.applyConstraints({
    width: canvas.width,
    height: canvas.height,
    aspectRatio: canvas.width / canvas.height,
  });

  (video.srcObject as MediaStream)?.getTracks().forEach(t => t.stop());
  video.srcObject = stream;
  await video.play();
  await video.requestPictureInPicture();

  video.addEventListener('leavepictureinpicture', () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
    }
    stream?.getTracks().forEach(t => t.stop());
    video.srcObject = null;
  }, { once: true });
};
