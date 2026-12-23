'use strict';
importScripts('pako.min.js', 'ball.js', 'logo.js');
// Works out the game's version of the logo without holding up the app.
self.onmessage = async ({ data: { src, png, len, size } }) => {
  try {
    const pic = await createImageBitmap(png);
    const draw = (w, h) => { const v = new OffscreenCanvas(w, h), x = v.getContext('2d', { willReadFrequently: true }), k = Math.min(w * .94 / pic.width, h * .94 / pic.height); x.imageSmoothingQuality = 'high'; x.drawImage(pic, (w - pic.width * k) / 2, (h - pic.height * k) / 2, pic.width * k, pic.height * k); return x.getImageData(0, 0, w, h).data; };
    const r = LogoTex.build(new Uint8Array(src), draw, len, size, pako, Ball); self.postMessage(r, [r.bytes.buffer]);
  } catch (e) { self.postMessage({ error: e.message || 'Could not prepare the logo.' }); }
};
