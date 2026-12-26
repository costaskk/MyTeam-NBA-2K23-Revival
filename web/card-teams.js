'use strict';
// The franchise of the cards that the card list has without a team: legends, retired players and prospects. Most follow from the game's own roster, where the
// player has the same number in a team of his time. The rest follow from the reward they are or from where the player is known from. One line for each team, card
// numbers as steps in base 36. The guests of the Crossover cards never played for a team and stay without one.
const CITY = 'Philadelphia,Milwaukee,Chicago,Cleveland,Boston,Los Angeles,Memphis,Atlanta,Miami,Charlotte,Utah,Sacramento,New York,Los Angeles,Orlando,Dallas,Brooklyn,Denver,Indiana,New Orleans,Detroit,Toronto,Houston,San Antonio,Phoenix,Oklahoma City,Minnesota,Portland,Golden State,Washington'.split(',');
(() => {
  const L = {
    0: '3a 10 14 c 1t k 24 1p 5 23 8 3 i 1f 3o c 2 2y y a 2 6e 2k 15 3y 3h 1 ai 1a 9 14 2i 7',
    1: '3b 2h 2 4e i 7 34 l 3 1o 9 2 12 i 7 1p 1k 2f d 3r b u 24 54 1n d 35 23 1 68 14 11 4 1u 2z',
    2: 'w 1k w 11 m 7 1 e l 1 1 1 t 1 1 1u s 4 1a 1b 17 g 2s 27 21 6 1u 1p 1s 1f c b u 1i o 5 c 2 2w 6 17 2 h 1q 3v 1 14 1 j 6p 7 h c d m t w n 11 13',
    3: '3d 5r h c d 1f 4k 6 26 c 5 5r 1t 1 w 39 j 7 4a 28 6 z 6 40 7x v 2f 1v r 2',
    4: 'x b 1n j y 2 h 5 12 2 1 12 3 e c 2l b 1l 1p 45 h h 14 8 2 h c 23 1 15 f 26 7 7 4 k 1 u 18 k 3u h 2 14 16 a w 3m 1y 1 3 65 8 8 1g f o e 4 2f k w',
    5: '4r 25 r x 27 2b 1y l 23 a 77 1 u f 16 1d u 1i h 1k 3 2v 2 w c 15 3 ax 4x s y',
    6: '3g 1a 4f 9 6 6q 2k h 3w q q 7 1r a 3e 52 20 1k 4t 5z 3 1 1n 32 17 11 1',
    7: '2m v 27 n 3 1s 46 a 11 1z 55 2o 6 1v 56 m 27 1b x 2 5 1n 1j 2l 95 d d 4 1l 1h',
    8: '2t 2u 2q 1 1 19 8 33 l 1t 4f s f 8 1h b2 19 33 a 17 ak d 9 5d',
    9: '3j 1e 42 j n v 15 2c 78 2 w 2r 1 3c u 71 2f k 2 ad 41 z x 1m',
    10: '51 1f 2h 6 a w 8 6 g 2v p 28 14 1y 5 1i 3p 11 12 1h u 10 19 3d m n 5g 22 1 8w 7 3 a 1 15 z 15 r c',
    11: '3l v i 4l 15 39 y 13 3 1l j 3e 13 v 1w 1s 10 s u 55 k h h g 4 2o 1v k 7 4 1 8k 1c 2i 15',
    12: '2y o e 4 1s x 2d p j 2h o u 5 a 7 2x 8 c d 18 4 2 39 29 1o m a 30 d 2 5q 49 8f a k 1v 9 w i',
    13: '30 n 1v f 14 7 9 1 1e v 7 o f 5 4 y h 7 g 1h c 1 1 1u 1 1 c 1 1 1i 1c 4 2 k 4 6 1y k z f 1q 2 3 1 3 v 10 u b p 4p j q f k l g 9 2q 1r 7t h 10 2 e i x 1c 5 a 1',
    14: '3o 1g 3i t 13 6q l 1j 1 3 b 2 7e 4 1f u y b 3u 2p 4q v 1 b 1 3 6w 4t g l 1b',
    15: '3p 1d 2j 4s f 1o a 19 o 2 7 a 3g 19 21 16 m k 4 s 4 a i 2j 6k 2 8 k 1l ag h 3u y 7 18 14',
    16: '35 l 3q 26 1 s 3q 1a 7t 1o 3i u 9w 3l 7j 30 z 1h 12',
    17: '3r 1c 7 2c f k o 2r t 1a i h 35 1n 1y 2e 2u 37 1c 1u 20 1w 12 19 22 1w s 1 82 1v 2n',
    18: '39 j 1g 9 y 2s l 8 g j 15 12 4 1 4 19 3 1c 29 51 1v l a y 6g 1 1z 9 g 2f v 22 2 1l 6u 11 1g 5 1r t p 1d',
    19: '4w o7 u 73 f4',
    20: '3u 10 f 1i 32 k 6 a 11 3 10 1b 41 1m b 1s 1k g 2r 9 v t u 1z 2a 2g c 4 z e 6 3f cr 12 7 1 k 1s',
    21: '2s 13 2h d 2n 5 18 d 54 2s 3c u 33 j 4b 4y eb 1s 32 7 z 1o',
    22: '3w 1n g 4 3d 2m 8 1 5 k e 26 3u 8 1 13 d w 2w 14 1s 1f u 1n 5v 3v 2p 1 5u 1o x 27 e 1w c k',
    23: '2z y e 1k 1e v 8 1p b i 49 12 2 1 2s h t f b 1b p 4k 5 1g u h 35 13 2e z 3p 28 1 65 3 s 2v 1 p 17 h 4 q',
    24: '3y 1v 7 3b s 14 30 3 1 y j j 7 f 2 2j 8 2j 1h p 1q 2v u g 1i 3 1t 92 7n 1b h 1n 8 1l',
    25: '5k 2 3 2g q 3e a 18 23 7t 13 2q a c u u z f 2 8 n 1l 32 r 1v 2w 1 21 1 7p 2 25 w g 12',
    26: '6d 81 g a 25 3k t 3h r 49 v 5 54 5k 1g d7 13',
    27: '41 6 8 q 6 g 2s r 2t b 4 g n o 1k 2 l 5 2a 1x e 12 1n q 3 d v 10 1z u 11 5e t 16 m e 30 r 5 1 8r 1u 17 2l',
    28: '4h c n l 15 5 h 2e m 3 3 7 4x p 3x 2n b n 8 19 25 g o u 19 2a 4 40 s 38 h 8k d v 2q 10 1h c',
    29: '2q 1d 3 17 3v 13 9 19 2 36 1z 6a 4 1w 13 2c u 1b q 6f r 9 4d k 1 h 5f v i k 20 r 1i 1m 1'
  }, NO = '5p 2 4 1r 3g 1 27 1 1 9 4 1 v 6 4 5 v 10 2 2 n 1c 44 8 5 k p 2 b v j 6 4 2 1 1 w 3v 1x 1 7 17 10 1 13 5 4 3 3 1 w 9 4 a n 20 5 d 1 1 2 8 e b 11 5h t 3e 1 1 1 1 12 1 1 1 1 1 1k d 5 n 1 1';
  const by = {}; CARDS.forEach(c => { by[c.id] = c; });
  const each = (s, f) => { let id = 2361000; s && s.split(' ').forEach(d => { const c = by['K' + (id += parseInt(d, 36))]; if (c) f(c); }); };
  Object.entries(L).forEach(([t, s]) => each(s, c => { if (c.t > 29) c.t = +t; }));
  // Rewards for one franchise that the card list has under the team the player went to later.
  Object.entries({ K2361126: 8, K2361128: 10, K2361143: 25, K2361311: 2, K2362943: 19, K2362947: 14, K2362957: 8, K2362970: 26 }).forEach(([id, t]) => { if (by[id]) by[id].t = t; });
  // Cards whose shirt number is not in the list. A 0 there does not mean number zero.
  each(NO, c => { c.nn = 1; });
})();
