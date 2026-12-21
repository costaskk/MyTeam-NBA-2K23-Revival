'use strict';
importScripts('pako.min.js', 'ball.js');

// Rebuild one variant at a time to bound memory and keep the launcher responsive.
self.onmessage = ({ data: { src, want, slots } }) => {
  try {
    for (const {key, len, size} of slots) {
      const bytes = key === want ? src.slice() : Ball.build(src, len, size, pako);
      self.postMessage({ key, bytes }, [bytes.buffer]);
    }
  } catch (e) {
    self.postMessage({ error: e.message || 'Could not prepare the selected ball.' });
  }
};
