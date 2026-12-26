'use strict';
importScripts('pako.min.js', 'ball.js', 'ball-mesh.js', 'ball-paint.js', 'ball-data.js', 'ball-3d.js');

// Rebuild one variant at a time to bound memory and keep the launcher responsive.
self.onmessage = async ({ data: { src, want, paint, slots } }) => {
  try {
    // A painted ball: its picture takes the place of the colour texture in a ball file of the game.
    let px; if (paint) px = await Ball3.paint(want, 1024);
    for (const {key, len, size} of slots) {
      const bytes = px ? Ball.build(src, len, size, pako, L => BallPaint.into(L, px, 1024)) : key === want ? src.slice() : Ball.build(src, len, size, pako);
      self.postMessage({ key, bytes }, [bytes.buffer]);
    }
  } catch (e) {
    self.postMessage({ error: e.message || 'Could not prepare the selected ball.' });
  }
};
