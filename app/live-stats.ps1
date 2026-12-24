# Reads player stats and shot positions while the game runs. Started by auto.ps1 as a second hidden process, so the scoreboard never waits for it.
# It looks at the picture of the game's window and nothing else. Out: save\auto_stats.json. auto.ps1 adds that to its own status.
# The classes work on plain pictures, so tools\simstats.ps1 can test them without the game.
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
// The screen on the arena wall: "33 PIPPEN 0 1 0 0 0" for five players a side, under the heading PTS AST RB FL BL.
// The letters are too small for Windows' text recognition, so names are compared with the names of the ten players on the court.
public class Wall {
  public class Row { public int Name; public double Fit, Next, Y; public int[] Cell = new int[5]; public double[] Sure = new double[5]; public bool Mine; public double X; }
  static readonly Dictionary<char, string[]> F = new Dictionary<char, string[]>();
  static void Add(string c, string rows) { F[c[0]] = rows.Split(' '); }
  static Wall() {
    Add("A","01110 10001 10001 11111 10001 10001 10001"); Add("B","11110 10001 10001 11110 10001 10001 11110"); Add("C","01110 10001 10000 10000 10000 10001 01110");
    Add("D","11110 10001 10001 10001 10001 10001 11110"); Add("E","1111 1000 1000 1110 1000 1000 1111"); Add("F","1111 1000 1000 1110 1000 1000 1000");
    Add("G","01110 10001 10000 10111 10001 10001 01110"); Add("H","10001 10001 10001 11111 10001 10001 10001"); Add("I","1 1 1 1 1 1 1");
    Add("J","00001 00001 00001 00001 00001 10001 01110"); Add("K","10001 10010 10100 11000 10100 10010 10001"); Add("L","1000 1000 1000 1000 1000 1000 1111");
    Add("M","1000001 1100011 1010101 1001001 1000001 1000001 1000001"); Add("N","10001 11001 10101 10011 10001 10001 10001"); Add("O","01110 10001 10001 10001 10001 10001 01110");
    Add("P","11110 10001 10001 11110 10000 10000 10000"); Add("Q","01110 10001 10001 10001 10101 10010 01101"); Add("R","11110 10001 10001 11110 10100 10010 10001");
    Add("S","01111 10000 10000 01110 00001 00001 11110"); Add("T","11111 00100 00100 00100 00100 00100 00100"); Add("U","10001 10001 10001 10001 10001 10001 01110");
    Add("V","10001 10001 10001 10001 10001 01010 00100"); Add("W","1000001 1000001 1000001 1001001 1010101 1100011 1000001"); Add("X","10001 10001 01010 00100 01010 10001 10001");
    Add("Y","10001 10001 01010 00100 00100 00100 00100"); Add("Z","11111 00001 00010 00100 01000 10000 11111"); Add(" ","000 000 000 000 000 000 000");
    Add("-","000 000 000 111 000 000 000"); Add("'","1 1 0 0 0 0 0"); Add(".","0 0 0 0 0 0 1");
    // The figures are square cut. The hole of the 0 is nearly filled by the glow of the screen (5 = half lit).
    Add("0","1111 1551 1551 1551 1551 1551 1111"); Add("1","011 111 011 011 011 011 011"); Add("2","1111 0001 0001 1111 1000 1000 1111"); Add("3","1111 0001 0001 0111 0001 0001 1111");
    Add("4","1001 1001 1001 1111 0001 0001 0001"); Add("5","1111 1000 1000 1111 0001 0001 1111"); Add("6","1111 1000 1000 1111 1001 1001 1111"); Add("7","1111 0001 0001 0010 0010 0100 0100");
    Add("8","1111 1001 1001 1111 1001 1001 1111"); Add("9","1111 1001 1001 1111 0001 0001 1111");
  }
  public static double[,] Draw(string s) {
    int w = -1; foreach (char c in s) w += (F.ContainsKey(c) ? F[c][0].Length : 3) + 1; double[,] o = new double[7, Math.Max(1, w)];
    int x = 0; foreach (char c in s) { string[] g = F.ContainsKey(c) ? F[c] : F[' ']; for (int r = 0; r < 7; r++) for (int i = 0; i < g[r].Length; i++) o[r, x + i] = g[r][i] == '1' ? 1 : g[r][i] == '5' ? .75 : 0; x += g[0].Length + 1; }
    return o;
  }
  double[,] g; int W, H; double S;
  // How well the ink in a box agrees with a word: 1 is the same picture, 0 has nothing in common.
  double Fit(int x0, int y0, int x1, int y1, double[,] w) {
    int n = 0, C = w.GetLength(1); double sa = 0, sb = 0, aa = 0, bb = 0, ab = 0; int step = Math.Max(1, (int)(S / 1.5));
    for (int y = y0; y < y1; y += step) for (int x = x0; x < x1; x += step) {
      double fy = (y + .5 - y0) / (y1 - y0) * 7 - .5, fx = (x + .5 - x0) / (x1 - x0) * C - .5; int iy = (int)Math.Floor(fy), ix = (int)Math.Floor(fx); double u = fx - ix, v = fy - iy;
      int a0 = Math.Max(0, iy), a1 = Math.Min(6, iy + 1), b0 = Math.Max(0, ix), b1 = Math.Min(C - 1, ix + 1);
      double t = (w[a0, b0] * (1 - u) + w[a0, b1] * u) * (1 - v) + (w[a1, b0] * (1 - u) + w[a1, b1] * u) * v, p = g[y, x];
      n++; sa += p; sb += t; aa += p * p; bb += t * t; ab += p * t;
    }
    if (n < 8) return -1; double c = ab - sa * sb / n, d = (aa - sa * sa / n) * (bb - sb * sb / n); return d <= 0 ? -1 : c / Math.Sqrt(d);
  }
  class Box { public int X0, Y0, X1, Y1; public double X { get { return (X0 + X1) / 2.0; } } public double Y { get { return (Y0 + Y1) / 2.0; } } public List<Box> In; }
  List<Box> Blobs(int min) {
    bool[] seen = new bool[W * H]; List<Box> o = new List<Box>(); int[] st = new int[W * H];
    for (int i = 0; i < W * H; i++) {
      if (seen[i] || g[i / W, i % W] * 255 < min) continue; int n = 0; st[n++] = i; seen[i] = true; Box b = new Box(); b.X0 = W; b.Y0 = H; int size = 0;
      while (n > 0) {
        int q = st[--n], y = q / W, x = q % W; size++; if (x < b.X0) b.X0 = x; if (x + 1 > b.X1) b.X1 = x + 1; if (y < b.Y0) b.Y0 = y; if (y + 1 > b.Y1) b.Y1 = y + 1;
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) { int u = y + dy, v = x + dx; if (u < 0 || v < 0 || u >= H || v >= W || seen[u * W + v] || g[u, v] * 255 < min) continue; seen[u * W + v] = true; st[n++] = u * W + v; }
      }
      double h = (b.Y1 - b.Y0) / S; if (h >= 4 && h <= 12 && b.X1 - b.X0 <= 14 * S && size > 5 * S * S) o.Add(b);
    }
    return o;
  }
  // p: 4 bytes per pixel, blue green red alpha. full: height of the whole window. Names: mine first, then the others.
  public static List<Row> Read(byte[] p, int w, int h, int full, string[] mine, string[] other) {
    Wall a = new Wall(); a.W = w; a.H = h; a.S = full / 720.0; a.g = new double[h, w];
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { int i = (y * w + x) * 4, b = p[i], q = p[i + 1], r = p[i + 2]; int hi = Math.Max(b, Math.Max(q, r)), lo = Math.Min(b, Math.Min(q, r)); a.g[y, x] = hi - lo > 70 ? 0 : (b + 2 * q + r) / 1020.0; }
    return a.Rows(mine, other);
  }
  List<Row> Rows(string[] mine, string[] other) {
    List<Box> all = Blobs(165); List<Row> o = new List<Row>(); all.Sort(delegate(Box a, Box b) { return a.Y.CompareTo(b.Y); });
    List<List<Box>> lines = new List<List<Box>>(); double at = -99;
    foreach (Box b in all) { if (b.X1 - b.X0 > 9 * S && b.Y1 - b.Y0 < 6 * S) continue; if (b.Y - at > 2.6 * S) lines.Add(new List<Box>()); lines[lines.Count - 1].Add(b); at = b.Y; }
    foreach (List<Box> l in lines) {
      l.Sort(delegate(Box a, Box b) { return a.X0.CompareTo(b.X0); });
      List<Box> c = new List<Box>();   // two figures of one number stand next to each other
      foreach (Box b in l) { Box k = c.Count > 0 ? c[c.Count - 1] : null; if (k != null && b.X0 - k.X1 < 2.6 * S && k.In.Count < 2 && b.X1 - b.X0 < 8 * S && k.X1 - k.X0 < 8 * S) { k.In.Add(b); k.X1 = b.X1; k.Y0 = Math.Min(k.Y0, b.Y0); k.Y1 = Math.Max(k.Y1, b.Y1); } else { Box n = new Box(); n.X0 = b.X0; n.X1 = b.X1; n.Y0 = b.Y0; n.Y1 = b.Y1; n.In = new List<Box>(); n.In.Add(b); c.Add(n); } }
      for (int i = 0; i + 4 < c.Count; i++) {
        double pitch = (c[i + 4].X - c[i + 1].X) / 3; if (pitch < 7 * S || pitch > 19 * S) continue; bool ok = true;
        for (int k = 1; k < 5 && ok; k++) if (Math.Abs(c[i + k].X - c[i + 1].X - (k - 1) * pitch) > pitch * .16) ok = false;
        if (!ok || Math.Abs(c[i + 1].X - c[i].X - pitch) > pitch * .3) continue;
        int top = H, foot = 0; double tall = 0; for (int k = 0; k < 5; k++) { top = Math.Min(top, c[i + k].Y0); foot = Math.Max(foot, c[i + k].Y1); tall = Math.Max(tall, c[i + k].Y1 - c[i + k].Y0); }
        if (top <= 0 || foot >= H || foot - top > tall * 1.35) continue; for (int k = 0; k < 5; k++) if (c[i + k].Y1 - c[i + k].Y0 < tall * .72 || c[i + k].X1 - c[i + k].X0 > pitch * .95) ok = false; if (!ok) continue;
        Row r = new Row(); r.X = c[i].X / W; r.Y = (top + foot) / 2.0 / H; if (!Who(c[i].X, pitch, top, foot, mine, other, r)) continue;
        for (int k = 0; k < 5; k++) Digits(c[i + k], r, k);
        o.Add(r); i += 4;
      }
    }
    return o;
  }
  // The name stands left of the figures, after the number on the shirt.
  bool Who(double first, double pitch, int top, int foot, string[] mine, string[] other, Row r) {
    int a = (int)(first - 6.05 * pitch), b = (int)(first - .75 * pitch), e = -1; if (a < 0) return false; List<int> from = new List<int>();
    // A figure of the shirt number can reach into the box, so every gap near its start is tried as the start of the name.
    for (int x = a; x < b; x++) { bool ink = false; for (int y = top; y < foot && !ink; y++) ink = g[y, x] > .66; if (!ink) continue; if (from.Count == 0 || x - e > pitch * .1 && x - a < pitch * 1.1) from.Add(x); else if (x - e > pitch * 1.3) break; e = x; }
    r.Fit = -1; r.Next = -1; string bn = null; int n = mine.Length + other.Length;
    foreach (int s in from) {
      if (e - s < pitch * .5) continue; double ratio = (e + 1 - s) / (double)(foot - top);
      for (int i = 0; i < n; i++) {
        string t = i < mine.Length ? mine[i] : other[i - mine.Length]; if (t.Length < 2) continue; double[,] d = Draw(t); double q = ratio / (d.GetLength(1) / 7.0); if (q < .7 || q > 1.16) continue;
        double f = Fit(s, top, e + 1, foot, d); if (f > r.Fit) { if (t != bn) r.Next = r.Fit; r.Fit = f; r.Name = i; bn = t; } else if (f > r.Next && t != bn) r.Next = f;
      }
    }
    r.Mine = r.Name < mine.Length; return r.Fit > .13 && r.Fit - r.Next > .05;
  }
  void Digits(Box c, Row r, int k) {
    int v = 0; double sure = 1; foreach (Box b in c.In) {
      double w = b.X1 - b.X0, h = b.Y1 - b.Y0; int best = 0; double bf = -2, nf = -2;
      // The glow fills the hole of a 0, so it is the one figure without a notch on either side.
      int dark = 0, n = 0, e = (int)Math.Max(1, Math.Round(S * .9)); for (int y = b.Y0 + e; y < b.Y1 - e; y++) for (int x = b.X0 + 1; x < b.X1 - 1; x++) { n++; if (g[y, x] < .62) dark++; }
      if (w / h < .56) { best = 1; bf = 1; nf = 0; } else if (n > 0 && dark < n * .07) { best = 0; bf = 1; nf = 0; } else for (int d = 0; d < 10; d++) { if (d == 1 && w / h > .7) continue; double f = Fit(b.X0, b.Y0, b.X1, b.Y1, Draw(((char)('0' + d)).ToString())); if (f > bf) { nf = bf; bf = f; best = d; } else if (f > nf) nf = f; }
      v = v * 10 + best; sure = Math.Min(sure, bf - nf);
    }
    r.Cell[k] = v; r.Sure[k] = sure;
  }
}
// Keeps the totals. A number has to be seen several times, and it can only climb by what fits between two looks.
public class Tally {
  readonly Dictionary<string, int> val = new Dictionary<string, int>(), cand = new Dictionary<string, int>(), votes = new Dictionary<string, int>(); readonly Dictionary<string, long> since = new Dictionary<string, long>();
  public int Get(string k) { int v; return val.TryGetValue(k, out v) ? v : 0; }
  public void Put(string k, int v) { if (v > Get(k)) val[k] = v; }
  public bool See(string k, int v, double sure, long ms, int step) {
    int now = Get(k); if (v == 8 && now == 0) v = 0;   // on that screen an 8 and a 0 look alike
    if (v == now) { cand.Remove(k); return false; }
    if (v < now || v - now > step * 3 || sure < .03) return false;
    int c; if (!cand.TryGetValue(k, out c) || c != v) { cand[k] = v; votes[k] = 1; since[k] = ms; return false; }
    votes[k]++; if (votes[k] < (v - now <= step ? 3 : 6) || ms - since[k] < 600) return false;
    val[k] = v; cand.Remove(k); return true;
  }
}
// Where the player with the ball stands. The game marks the player the owner controls with a yellow bar under a red ring,
// and the Clutch Time court has a thin green line four points out.
public class Spot {
  public long T; public bool Seen; public double X, Y, Bar; public int Side = -1; public int Panel; public double Fit; public int Hit, Clear;   // Side: 1 behind the green line, 0 in front of it, -1 unknown
  static bool Yellow(byte[] p, int i) { int b = p[i], g = p[i + 1], r = p[i + 2]; return r > 98 && g > 84 && b < 100 && r - b > 62 && g - b > 52 && Math.Abs(r - g) < 38; }
  static int Green(byte[] p, int i) { return p[i + 1] - Math.Max(p[i], p[i + 2]); }
  // p: the whole window, 1280 by 720, 4 bytes per pixel.
  public static Spot Look(byte[] p, int W, int H, long t) {
    Spot s = new Spot(); s.T = t; s.Panel = Panel1(p, W); FindBar(p, W, H, s); if (s.Seen) s.Side = Behind(p, W, H, s); return s;
  }
  static void FindBar(byte[] p, int W, int H, Spot s) {
    int[] w0 = new int[H], a0 = new int[H], b0 = new int[H];
    for (int y = 130; y < H - 24; y++) {
      int best = 0, ba = 0, bb = 0, start = -1, last = -99, ink = 0;
      for (int x = 20; x < W - 20; x++) {
        if (y > 560 && x > 1020) break;   // the scoreboard
        if (Yellow(p, (y * W + x) * 4)) { if (x - last > 14) { start = x; ink = 0; } last = x; ink++; int len = last - start + 1; if (len > best && ink > len * .55) { best = len; ba = start; bb = last; } }
      }
      w0[y] = best; a0[y] = ba; b0[y] = bb;
    }
    double score = 0;
    for (int y = 131; y < H - 25; y++) {
      int w = w0[y]; if (w < 32 || w > 150) continue; int n = 1; while (y + n < H - 24 && Math.Abs(a0[y + n] - a0[y]) < 9 && Math.Abs(b0[y + n] - b0[y]) < 9 && n < 12) n++;
      if (n < 2 || n > w * .14 + 3) { y += n - 1; continue; }
      // black edges above and below, and red of the ring in the half circle above
      int cx = (a0[y] + b0[y]) / 2, red = 0; for (int q = y - (int)(w * .62); q < y; q++) for (int x = a0[y] - 4; x <= b0[y] + 4; x++) { if (q < 0 || x < 0 || x >= W) continue; int i = (q * W + x) * 4; if (p[i + 2] > 110 && p[i + 2] - p[i + 1] > 60 && p[i + 2] - p[i] > 60) red++; }
      double v = Math.Min(1, red / (w * 1.1)); if (v < .28) { y += n - 1; continue; }
      if (v * w > score) { score = v * w; s.Seen = true; s.Bar = w; s.X = cx; s.Y = y - w * .29; } y += n - 1;
    }
  }
  // Follows several lines from the feet towards the far basket and looks for the thin green line. Seeing it says more than not
  // seeing it: players, the letters on the floor and the basket's stand hide it here and there.
  // At the sides the line runs so steeply that a look ahead starts in front of it. Then the ground just behind him is looked at too.
  static int Behind(byte[] p, int W, int H, Spot s) { int a = Behind(p, W, H, s, 0), hit = s.Hit, clear = s.Clear; if (a == 1 || hit > 3) return a; int b = Behind(p, W, H, s, 1.1); if (s.Hit > 3) return b; s.Hit = hit; s.Clear = clear; return a; }
  static int Behind(byte[] p, int W, int H, Spot s, double from) {
    double[] off = { -3, -2.6, -2.2, -1.8, -1.45, -1.1, 1.1, 1.45, 1.8, 2.2, 2.6, 3 }; int hit = 0, clear = 0; double hoopY = H * .185, run = Math.Max(1, s.Y - hoopY);
    if (run < 30) return 0; List<double[]> at = new List<double[]>();
    foreach (double o in off) {
      double x0 = s.X + o * s.Bar, x1 = W * .47 + (x0 - W * .47) * .25, back = Math.Min(s.Bar * from, H - 4 - s.Y), y0 = s.Y + back, len = Math.Sqrt((x1 - x0) * (x1 - x0) + (run + back) * (run + back)); if (x0 < 6 || x0 > W - 6) continue;
      int streak = 0, floor = 0, seen = 0; int found = 0, before = -99;
      for (double d = 0; d < len; d += .5) {
        int x = (int)(x0 + (x1 - x0) * d / len), y = (int)(y0 - (run + back) * d / len); if (x < 3 || x >= W - 3 || y < 60) break; int e = Green(p, (y * W + x) * 4), i = (y * W + x) * 4;
        if (e < -6 && p[i + 2] > 120) floor++; seen++;
        if (e > 14 && p[i + 1] > 105) streak++; else { if (streak >= 2 && streak <= 18 && d - before > 8 && Thin(p, W, H, x, y + streak / 4)) { found++; at.Add(new double[] { x, y, o }); } if (streak > 18) before = (int)d; streak = 0; }
      }
      if (found == 0 && floor > seen * .72) clear++;
    }
    double[] pa = null; double slope = 0;
    // The hits have to lie on one flat line. The largest set that does counts.
    foreach (double[] a in at) foreach (double[] b in at) { if (b[0] - a[0] < s.Bar * .6) continue; double k = (b[1] - a[1]) / (b[0] - a[0]); if (Math.Abs(k) > .75) continue; int n = 0; double was = -99; foreach (double[] c in at) if (c[2] != was && Math.Abs(c[1] - a[1] - k * (c[0] - a[0])) < s.Bar * .1 + 4) { n++; was = c[2]; } if (n > hit) { hit = n; pa = a; slope = k; } }
    s.Hit = hit; s.Clear = clear; if (clear >= 4 && clear > hit * 2.5) return 0; if (hit < 4) return -1;
    // A line beside him counts only if it passes behind his feet as well: where is it at his place? With hits on both sides the bend is known too.
    List<double[]> on = new List<double[]>(); bool left = false, right = false; foreach (double[] c in at) if (Math.Abs(c[1] - pa[1] - slope * (c[0] - pa[0])) < s.Bar * .1 + 4) { on.Add(c); if (c[0] < s.X) left = true; else right = true; }
    double ly = Bend(on, s.X, left && right && on.Count >= 5); double gap = s.Y - ly, sure = s.Bar * .06 + 1; return gap > sure ? 1 : gap < -sure ? 0 : -1;
  }
  // Least squares through the points, straight or with a bend, read at x.
  static double Bend(List<double[]> q, double x, bool bend) {
    double n = q.Count, a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0; foreach (double[] z in q) { double u = (z[0] - x) / 100, v = z[1]; a += u; b += u * u; c += u * u * u; d += u * u * u * u; e += v; f += u * v; g += u * u * v; }
    double k = n * b - a * a, line = Math.Abs(k) < 1e-6 ? e / n : (e * b - a * f) / k; if (!bend) return line;
    double det = n * (b * d - c * c) - a * (a * d - c * b) + b * (a * c - b * b); if (Math.Abs(det) < 1e-3) return line; double r = (e * (b * d - c * c) - a * (f * d - c * g) + b * (f * c - b * g)) / det; return Math.Abs(r - line) < 40 ? r : line;
  }
  // The four-point line runs on to both sides at nearly the same height. Letters on the floor do not.
  static bool Thin(byte[] p, int W, int H, int x, int y) {
    int ok = 0; foreach (int dx in new int[] { -14, -9, 9, 14 }) for (int q = -7; q <= 7; q++) { int a = x + dx, b = y + q; if (a < 0 || a >= W || b < 1 || b >= H - 1) continue; if (Green(p, (b * W + a) * 4) > 10 && Green(p, (Math.Max(0, b - 7) * W + a) * 4) < 8 && Green(p, (Math.Min(H - 1, b + 7) * W + a) * 4) < 8) { ok++; break; } }
    return ok >= 3;
  }
  // The panel RELEASE / COVERAGE opens at the top when the owner lets the ball go. 0: not there. Any other number changes with its text.
  static int Panel1(byte[] p, int W) {
    int w = 0, n = 0; for (int x = 520; x < 760; x += 2) { n++; for (int y = 36; y <= 39; y++) { int i = (y * W + x) * 4; if (p[i] > 170 && p[i + 1] > 170 && p[i + 2] > 170) { w++; break; } } }
    if (w < n * .85) return 0; int dark = 0, m = 0; for (int x = 512; x < 768; x += 4) { int i = (44 * W + x) * 4; m++; if (p[i + 1] < 90) dark++; } if (dark < m * .45) return 0;
    int h = 17; for (int c = 0; c < 16; c++) { int s = 0; for (int x = 512 + c * 16; x < 526 + c * 16; x++) for (int y = 60; y < 76; y++) { int i = (y * W + x) * 4; if (Math.Max(p[i + 1], p[i + 2]) > 110) s++; } h = h * 31 + s / 28; }
    return h == 0 ? 1 : h;
  }
  // ---- the opponent with the ball: a thin grey ring under his feet. It is a neutral grey, which the court has nowhere else in that shape. ----
  static readonly double[] CosA = new double[48], SinA = new double[48];
  static Spot() { for (int i = 0; i < 48; i++) { CosA[i] = Math.Cos(i * Math.PI / 24); SinA[i] = Math.Sin(i * Math.PI / 24); } }
  static bool Grey(byte[] p, int i) { int b = p[i], g = p[i + 1], r = p[i + 2], hi = Math.Max(b, Math.Max(g, r)), lo = Math.Min(b, Math.Min(g, r)); return lo > 104 && hi < 214 && hi - lo < 27 && b <= r + 8; }
  public static Spot LookFoe(byte[] p, int W, int H, long t) { Spot s = new Spot(); s.T = t; FindRing(p, W, H, s); if (s.Seen) { s.Side = Behind(p, W, H, s); s.Tag = Cut(p, W, H, (int)s.X - TagW / 2, (int)s.Foot - 3); } return s; }
  // His name stands right under the ring.
  public const int TagW = 180, TagH = 32; public byte[] Tag; public double Foot;
  static byte[] Cut(byte[] p, int W, int H, int x0, int y0) { byte[] o = new byte[TagW * TagH * 4]; for (int y = 0; y < TagH; y++) for (int x = 0; x < TagW; x++) { int a = x0 + x, b = y0 + y, i = (y * TagW + x) * 4; o[i + 3] = 255; if (a < 0 || b < 0 || a >= W || b >= H) continue; int q = (b * W + a) * 4; o[i] = p[q]; o[i + 1] = p[q + 1]; o[i + 2] = p[q + 2]; } return o; }
  static bool Ink(byte[] m, int W, int H, double x, double y, int r) { int a = (int)Math.Round(x), b = (int)Math.Round(y); if (a < r || b < r || a >= W - r || b >= H - r) return false; for (int v = -r; v <= r; v++) for (int u = -r; u <= r; u++) if (m[(b + v) * W + a + u] != 0) return true; return false; }
  // Share of the ring that is there, minus ink where a ring has none. o: how many of its eight parts are there.
  static double RingFit(byte[] m, int W, int H, double cx, double cy, double rx, double ry, double tilt, out int o) {
    double c = Math.Cos(tilt), s = Math.Sin(tilt); int hit = 0, off = 0; int[] part = new int[8];
    for (int i = 0; i < 48; i++) {
      double u = CosA[i] * rx, v = SinA[i] * ry; if (Ink(m, W, H, cx + u * c - v * s, cy + u * s + v * c, 1)) { hit++; part[i / 6]++; }
      double k = 1 + 9 / rx, q = 1 + 9 / ry; if (Ink(m, W, H, cx + u * k * c - v * q * s, cy + u * k * s + v * q * c, 1)) off++; k = 1 - 9 / rx; q = 1 - 9 / ry; if (Ink(m, W, H, cx + u * k * c - v * q * s, cy + u * k * s + v * q * c, 1)) off++;
    }
    o = 0; foreach (int n in part) if (n >= 3) o++; return (hit - off * .4) / 48.0;
  }
  public static bool Black;   // only for old pictures of a game whose floor was missing
  static bool Floor(byte[] p, int i) { if (Black) return p[i] < 26 && p[i + 1] < 26 && p[i + 2] < 26; return Green(p, i) < -6 && p[i + 2] > 120 && p[i + 2] - p[i] > 24 && p[i + 2] - p[i + 1] < 62; }
  // How much of the ground just outside the ring is court.
  static double Ground(byte[] p, int W, int H, double[] q) {
    double c = Math.Cos(q[4]), s = Math.Sin(q[4]); int n = 0, k = 0; foreach (double z in new double[] { 1.24, 1.45 }) for (int i = 0; i < 48; i += 2) { double u = CosA[i] * q[2] * z, v = SinA[i] * q[3] * z; int x = (int)(q[0] + u * c - v * s), y = (int)(q[1] + u * s + v * c); if (x < 0 || y < 0 || x >= W || y >= H) continue; n++; if (Floor(p, (y * W + x) * 4)) k++; } return n < 12 ? 0 : (double)k / n;
  }
  static double Inside(byte[] p, int W, int H, double[] q) { int n = 0, k = 0; foreach (double z in new double[] { .3, .55, .78 }) for (int i = 0; i < 48; i += 3) { int x = (int)(q[0] + CosA[i] * q[2] * z), y = (int)(q[1] + SinA[i] * q[3] * z); if (x < 0 || y < 0 || x >= W || y >= H) continue; n++; if (Floor(p, (y * W + x) * 4)) k++; } return n == 0 ? 0 : (double)k / n; }
  static void FindRing(byte[] p, int W, int H, Spot s) {
    const int Top = 120; byte[] m = new byte[W * H]; int[] sum = new int[(W + 1) * (H + 1)];
    for (int y = 0; y < H; y++) { int row = 0; for (int x = 0; x < W; x++) { bool k = y >= Top && !(y > 560 && x > 1020) && Grey(p, (y * W + x) * 4); if (k) { m[y * W + x] = 1; row++; } sum[(y + 1) * (W + 1) + x + 1] = sum[y * (W + 1) + x + 1] + row; } }
    // Shirts and shoes are areas, a ring is a line.
    List<int> ink = new List<int>(); byte[] n = new byte[W * H];
    for (int y = Top; y < H - 8; y++) for (int x = 8; x < W - 8; x++) { if (m[y * W + x] == 0) continue; int a = sum[(y + 7) * (W + 1) + x + 7] - sum[(y - 6) * (W + 1) + x + 7] - sum[(y + 7) * (W + 1) + x - 6] + sum[(y - 6) * (W + 1) + x - 6]; if (a >= 12 && a <= 88) { n[y * W + x] = 1; if (((x + y) & 1) == 0) ink.Add(y * W + x); } }
    if (ink.Count < 30) return; if (ink.Count > 9000) { List<int> l = new List<int>(); int st = ink.Count / 9000 + 1; for (int i = 0; i < ink.Count; i += st) l.Add(ink[i]); ink = l; }
    int cw = W / 5 + 2, ch = H / 5 + 2; int[] acc = new int[cw * ch]; List<double[]> top = new List<double[]>();
    for (double w = 46; w < 172; w *= 1.11) foreach (double r in new double[] { .40, .50, .62 }) {
      Array.Clear(acc, 0, acc.Length); double rx = w / 2, ry = rx * r;
      for (int i = 0; i < 48; i += 2) { int dx = (int)Math.Round(CosA[i] * rx), dy = (int)Math.Round(SinA[i] * ry); foreach (int q in ink) { int x = q % W + dx, y = q / W + dy; if (x < 0 || y < Top || x >= W || y >= H) continue; acc[y / 5 * cw + x / 5]++; } }
      int a1 = 0, b1 = 0; for (int i = 0; i < acc.Length; i++) if (acc[i] > acc[a1]) a1 = i; for (int i = 0; i < acc.Length; i++) if (acc[i] > acc[b1] && (Math.Abs(i % cw - a1 % cw) > 6 || Math.Abs(i / cw - a1 / cw) > 6)) b1 = i;
      foreach (int k in new int[] { a1, b1 }) top.Add(new double[] { acc[k] / w, k % cw * 5 + 2, k / cw * 5 + 2, rx, ry });
    }
    top.Sort(delegate(double[] a, double[] b) { return b[0].CompareTo(a[0]); }); double best = 0;
    for (int i = 0; i < top.Count && i < 40; i++) {
      double[] q = { top[i][1], top[i][2], top[i][3], top[i][4], 0 }; int o; double f = RingFit(n, W, H, q[0], q[1], q[2], q[3], 0, out o); double[] step = { 4, 4, 4, 3, .09 };
      for (int round = 0; round < 4; round++) { bool moved = true; for (int loop = 0; loop < 5 && moved; loop++) { moved = false; for (int d = 0; d < 5; d++) foreach (int g in new int[] { -1, 1 }) { double[] z = (double[])q.Clone(); z[d] += g * step[d]; if (z[2] < 20 || z[3] < z[2] * .3 || z[3] > z[2] * .8 || Math.Abs(z[4]) > .35) continue; int e; double v = RingFit(n, W, H, z[0], z[1], z[2], z[3], z[4], out e); if (v > f + 1e-9) { f = v; q = z; o = e; moved = true; } } } for (int d = 0; d < 5; d++) step[d] *= .6; }
      if (f <= best || f < .60 || o < 5) continue; double land = Ground(p, W, H, q); if (land > .5 && Inside(p, W, H, q) > .3) { best = f; s.Seen = true; s.X = q[0]; s.Y = q[1]; s.Bar = q[2] * 2; s.Fit = f; s.Foot = q[1] + q[3]; }
    }
  }
}
// The last seconds of play. Judge says whether the shot that changed the score at time t came from behind the four-point line.
public class Trail {
  readonly List<Spot> L = new List<Spot>(); public int Frames, Seen;
  public void Add(Spot s) { lock (L) { L.Add(s); Frames++; if (s.Seen) Seen++; while (L.Count > 90) L.RemoveAt(0); } }
  // The same for a shot of the other team. The game shows no release for it, so the last second the ring was seen on the shooter counts:
  // it is with him until the ball is on its way. A wrong four would cost the owner a point, so the pictures have to agree more clearly.
  public string JudgeFoe(long t, long gap, out string why, out Spot key) {
    key = null; lock (L) {
      if (gap >= 2600) { why = "the scoreboard was away for " + gap + " ms"; return ""; }
      long end = 0; foreach (Spot s in L) if (s.Seen && s.T >= t - 4600 && s.T <= t - 1200) end = s.T; if (end == 0) { why = "no ring seen"; return ""; }
      int far = 0, near = 0, blind = 0; foreach (Spot s in L) { if (!s.Seen || s.T < end - 1300 || s.T > end) continue; if (s.Side == 1) far++; else if (s.Side == 0) near++; else blind++; key = s; }
      why = "ring last seen " + (t - end) + " ms before, behind the line " + far + ", in front " + near + ", unclear " + blind; int n = far + near;
      if (n < 2) return ""; if (far >= 2 && far >= n * .75) return "four"; if (near >= n * .6) return "three"; return "";
    }
  }
  public List<Spot> Tags(long from, long to) { lock (L) { List<Spot> o = new List<Spot>(); foreach (Spot s in L) if (s.Seen && s.Tag != null && s.T >= from && s.T <= to) o.Add(s); return o; } }
  // gap: how long the scoreboard was out of sight before it changed. Then only a release that was seen tells when the shot went up.
  public string Judge(long t, long gap, out string why) {
    lock (L) {
      if (gap < 2600) gap = 0; long shot = 0; for (int i = 1; i < L.Count; i++) if (L[i].T > t - 5200 - gap && L[i].T < t - 150 && L[i].Panel != 0 && L[i].Panel != L[i - 1].Panel && (L[i - 1].Panel == 0 || shot == 0 || L[i].T - shot > 900)) shot = L[i].T;
      if (shot == 0 && gap > 0) { why = "the scoreboard was away for " + gap + " ms and no release was seen"; return ""; }
      long a = shot > 0 ? shot - 1100 : t - 3400, b = shot > 0 ? shot + 60 : t - 1500; int far = 0, near = 0, blind = 0; foreach (Spot s in L) { if (s.T < a || s.T > b) continue; if (s.Side == 1) far++; else if (s.Side == 0) near++; else blind++; }
      why = (shot > 0 ? "release seen" : "no release panel") + ", behind the line " + far + ", in front " + near + ", unclear " + blind; int n = far + near;
      if (n < 2) return ""; if (far >= n * .66) return "four"; if (near >= n * .66) return "three"; return "";
    }
  }
}
// Copies a part of the game's window from the screen, scaled to the size asked for.
public static class Cam {
  [StructLayout(LayoutKind.Sequential)] struct RC { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] struct PT { public int X, Y; }
  public static double[] View = { 0, 0, 1, 1 };   // the 16:9 part of the window, like in auto.ps1
  [StructLayout(LayoutKind.Sequential)] struct BI { public int Size, W, H; public short Planes, Bits; public int Comp, Img, XP, YP, Used, Imp, C0; }
  [DllImport("user32.dll")] static extern IntPtr GetDC(IntPtr h);
  [DllImport("user32.dll")] static extern int ReleaseDC(IntPtr h, IntPtr dc);
  [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h, out RC r);
  [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref PT p);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr dc);
  [DllImport("gdi32.dll")] static extern IntPtr CreateDIBSection(IntPtr dc, ref BI i, uint use, out IntPtr bits, IntPtr s, uint o);
  [DllImport("gdi32.dll")] static extern IntPtr SelectObject(IntPtr dc, IntPtr o);
  [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr o);
  [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr dc);
  [DllImport("gdi32.dll")] static extern int SetStretchBltMode(IntPtr dc, int m);
  [DllImport("gdi32.dll")] static extern bool StretchBlt(IntPtr d, int x, int y, int w, int h, IntPtr s, int sx, int sy, int sw, int sh, uint rop);
  public static IntPtr Front(int pid) { IntPtr h = GetForegroundWindow(); uint p; GetWindowThreadProcessId(h, out p); return p == (uint)pid ? h : IntPtr.Zero; }
  public static int[] Size(IntPtr h) { RC r; if (h == IntPtr.Zero || IsIconic(h) || !GetClientRect(h, out r)) return null; int w = r.R - r.L, t = r.B - r.T; return w < 640 || t < 360 ? null : new int[] { w, t }; }
  public static int Tall(IntPtr h) { int[] z = Size(h); return z == null ? 0 : (int)(z[1] * View[3]); }
  // w = 0 keeps the size on the screen. The size that came out is in got.
  public static byte[] Grab(IntPtr h, double x0, double y0, double x1, double y1, int w, int t, out int[] got) {
    got = null; int[] z = Size(h); PT p = new PT(); if (z == null || !ClientToScreen(h, ref p)) return null; p.X += (int)(View[0] * z[0]); p.Y += (int)(View[1] * z[1]); z[0] = (int)(View[2] * z[0]); z[1] = (int)(View[3] * z[1]); int sx = p.X + (int)(x0 * z[0]), sy = p.Y + (int)(y0 * z[1]), sw = (int)((x1 - x0) * z[0]), sh = (int)((y1 - y0) * z[1]); if (w < 1) { w = sw; t = sh; }
    IntPtr scr = GetDC(IntPtr.Zero), dc = CreateCompatibleDC(scr), bits, bmp, old; BI i = new BI(); i.Size = 40; i.W = w; i.H = -t; i.Planes = 1; i.Bits = 32; bmp = CreateDIBSection(scr, ref i, 0, out bits, IntPtr.Zero, 0);
    try { if (bmp == IntPtr.Zero) return null; old = SelectObject(dc, bmp); SetStretchBltMode(dc, 3); bool ok = StretchBlt(dc, 0, 0, w, t, scr, sx, sy, sw, sh, 0x00CC0020); byte[] o = new byte[w * t * 4]; if (ok) Marshal.Copy(bits, o, 0, o.Length); SelectObject(dc, old); got = new int[] { w, t }; return ok ? o : null; }
    finally { if (bmp != IntPtr.Zero) DeleteObject(bmp); DeleteDC(dc); ReleaseDC(IntPtr.Zero, scr); }
  }
}
// Looks at the court five times a second in its own thread, so reading text never makes it miss a shot.
public class Lookout {
  public readonly Trail Trail = new Trail(), Foe = new Trail(); public byte[] Snap, FoeSnap; public long SnapAt, FoeAt; public string Error = ""; volatile bool stop; readonly int pid; int panel;
  public Lookout(int gamePid) { pid = gamePid; }
  public static long Now() { return (DateTime.UtcNow.Ticks - 621355968000000000L) / 10000; }
  public void Start() { Thread t = new Thread(Run); t.IsBackground = true; t.Priority = ThreadPriority.BelowNormal; t.Start(); }
  public void Stop() { stop = true; }
  void Run() {
    while (!stop) {
      long a = Now(); try { IntPtr h = Cam.Front(pid); int[] z; if (h != IntPtr.Zero) { byte[] p = Cam.Grab(h, 0, 0, 1, 1, 1280, 720, out z); if (p != null) { Spot s = Spot.Look(p, 1280, 720, a); Trail.Add(s); if (s.Panel != 0 && s.Panel != panel) { Snap = p; SnapAt = a; } panel = s.Panel; Spot f = Spot.LookFoe(p, 1280, 720, a); Foe.Add(f); if (f.Seen) { FoeSnap = p; FoeAt = a; } } } } catch (Exception e) { Error = e.Message; }
      int left = 190 - (int)(Now() - a); Thread.Sleep(Math.Max(60, left));
    }
  }
}
'@

# Every name the wall screen may show for a player: the surname, or everything after the first name.
$SurnameFirst = 'YAO MING', 'YI JIANLIAN', 'SUN YUE', 'WANG ZHIZHI', 'ZHOU QI', 'MENGKE BATEER'
function Get-WallNames([string]$Name) {
  $n = ($Name.Normalize([Text.NormalizationForm]::FormD) -replace '\p{M}', '').ToUpperInvariant() -replace "[^A-Z '\-\.]", ''
  $n = ($n -replace '\s+(JR\.?|SR\.?|I{2,3}|IV)$', '').Trim(); $w = @($n -split '\s+'); if ($w.Count -lt 2) { return @($n) }; if ($n -in $SurnameFirst) { return @($w[0]) }
  @($w[-1], ($w[1..($w.Count - 1)] -join ' ')) | Select-Object -Unique
}
function New-WallList($Players) { $n = @(); $id = @(); foreach ($p in @($Players)) { if (-not $p.n) { continue }; foreach ($a in @(Get-WallNames $p.n)) { $n += $a; $id += [string]$p.id } }; @{ n = [string[]]$n; id = $id } }
# Which team a row belongs to. A surname both teams have goes to the half of the screen where the other names of that team stand.
function Set-WallSides($Rows, $Mine, $Theirs) {
  $n = $Mine.n.Count; $x = @{ mine = @(); foe = @() }; $open = @()
  foreach ($r in $Rows) { $name = if ($r.Mine) { $Mine.n[$r.Name] } else { $Theirs.n[$r.Name - $n] }; if ($name -in $Mine.n -and $name -in $Theirs.n) { $open += @{ r = $r; name = $name } } elseif ($r.Mine) { $x.mine += $r.X } else { $x.foe += $r.X } }
  foreach ($q in $open) { $a = if ($x.mine.Count) { [math]::Abs($q.r.X - ($x.mine | Measure-Object -Average).Average) } else { $null }; $b = if ($x.foe.Count) { [math]::Abs($q.r.X - ($x.foe | Measure-Object -Average).Average) } else { $null }
    if ($null -eq $a -and $null -eq $b) { $q.r.Name = -1; continue }; $mineIt = if ($null -eq $a) { $b -gt .12 } elseif ($null -eq $b) { $a -lt .12 } else { $a -lt $b }
    $q.r.Mine = $mineIt; $q.r.Name = if ($mineIt) { [array]::IndexOf($Mine.n, $q.name) } else { $n + [array]::IndexOf($Theirs.n, $q.name) } }
}
# Rows of one look at the wall. Players the job does not know are left out, and so is a surname that two of one team share.
function Add-WallRows($Rows, $Mine, $Tally, [long]$Ms, $Foes = $null) {
  if ($Foes) {
    # The other team's rows as if they were the only ones, with keys of their own.
    $k = $Mine.n.Count; $own = @{ n = $Foes.n; id = @($Foes.id | ForEach-Object { if ($_) { "o:$_" } else { '' } }) }; $theirs = @($Rows | Where-Object { -not $_.Mine -and $_.Name -ge $k } | ForEach-Object { [pscustomobject]@{ Mine = $true; Name = $_.Name - $k; Cell = $_.Cell; Sure = $_.Sure } })
    return Add-WallRows $theirs $own $Tally $Ms
  }
  $new = $false; $keys = 'pts', 'ast', 'reb', 'pf', 'blk'
  foreach ($r in $Rows) {
    if (-not $r.Mine -or $r.Name -lt 0) { continue }; $name = $Mine.n[$r.Name]; $ids = @(for ($i = 0; $i -lt $Mine.n.Count; $i++) { if ($Mine.n[$i] -eq $name) { $Mine.id[$i] } }) | Select-Object -Unique; if (@($ids).Count -ne 1 -or -not @($ids)[0]) { continue }
    for ($k = 0; $k -lt 5; $k++) { if ($Tally.See("$(@($ids)[0])/$($keys[$k])", $r.Cell[$k], $r.Sure[$k], $Ms, $(if ($k) { 1 } else { 4 }))) { $new = $true } }
  }
  $new
}

# ---------- the second process: auto.ps1 -Role stats ends up here, with its window and text functions already loaded ----------
$script:Seq = 0; $script:Judged = @{}; $script:ByPlay = @{}; $script:ByTag = @{}; $script:StripPts = @{}
# The strip under the players named a scorer. The newest basket of that side that has no name yet is that player's.
function Set-Scorer([string]$Id, [int]$Pts, [long]$Now, [string]$Side = 'home') {
  $was = 0; $key = "$Side/$Id"; if ($script:StripPts.ContainsKey($key)) { $was = $script:StripPts[$key] }; if ($Pts -le $was) { return $false }
  $script:StripPts[$key] = $Pts; $q = @($script:Plays | Where-Object { $_.side -eq $Side -and -not $script:ByPlay.ContainsKey([int]$_.n) -and $_.t -le $Now -and $Now - $_.t -lt 9000 }); if (-not $q.Count) { return $false }
  $p = $q[-1]; if ($p.pts -gt $Pts - $was -and $was) { return $false }; $n = [int]$p.n; $script:ByPlay[$n] = $Id
  # The ring was on somebody else, so where it was says nothing about this shot.
  if ($Side -eq 'away' -and $script:ByTag[$n] -and $script:ByTag[$n] -ne $Id) { if ($script:Judged[$n] -eq 'four') { $script:Judged[$n] = 'unsure'; Write-Log "shot $n`: the ring was on $($script:FoeNames[$script:ByTag[$n]]), $($script:FoeNames[$Id]) scored, so it is no four" }; $script:ByTag.Remove($n) }
  $true
}
# The name under the ring. Words: what was read there.
function Find-Tag($Words, $Foes) {
  $hit = @(); foreach ($w in @($Words)) { $p = Get-Plain $w.t; if ($p.Length -lt 3) { continue }; for ($i = 0; $i -lt $Foes.n.Count; $i++) { $n = Get-Plain $Foes.n[$i]; if ($Foes.id[$i] -and ($p -eq $n -or ($n.Length -ge 5 -and (Get-Edit $p $n) -le 1))) { $hit += $Foes.id[$i] } } }
  $hit = @($hit | Select-Object -Unique); if ($hit.Count -eq 1) { $hit[0] } else { '' }
}
function Read-Tag($Spots, $Foes) {
  $votes = @{}; foreach ($s in @($Spots | Select-Object -Last 4)) { $b = $null; $z = $null; try { $b = New-Object Drawing.Bitmap ([Spot]::TagW), ([Spot]::TagH), ([Drawing.Imaging.PixelFormat]::Format32bppArgb); $d = $b.LockBits((New-Object Drawing.Rectangle 0, 0, $b.Width, $b.Height), 'WriteOnly', 'Format32bppArgb'); [Runtime.InteropServices.Marshal]::Copy($s.Tag, 0, $d.Scan0, $s.Tag.Length); $b.UnlockBits($d)
      $z = [Win]::Part($b, 0, 0, 1, 1, 4); $id = Find-Tag @(Read-Words $z 0 0 1 1) $Foes; if ($id) { $votes[$id] = 1 + [int]$votes[$id] } } catch {} finally { if ($z) { $z.Dispose() }; if ($b) { $b.Dispose() } } }
  $top = @($votes.GetEnumerator() | Sort-Object Value -Descending); if ($top.Count -and ($top.Count -eq 1 -or $top[0].Value -gt $top[1].Value)) { $top[0].Key } else { '' }
}
function Save-LivePicture([byte[]]$Raw, [int]$W, [int]$H, [string]$Name) {
  try {
    if ($script:LivePics -ge 24) { return }; $script:LivePics++; $dir = Join-Path $Pics 'live'; New-Item -ItemType Directory -Force -Path $dir | Out-Null
    $old = @(Get-ChildItem -LiteralPath $dir -Filter 'live_*.jpg' | Sort-Object LastWriteTime); if ($old.Count -ge 60) { $old | Select-Object -First ($old.Count - 59) | Remove-Item -Force }
    $b = New-Object Drawing.Bitmap $W, $H, ([Drawing.Imaging.PixelFormat]::Format32bppRgb); $d = $b.LockBits((New-Object Drawing.Rectangle 0, 0, $W, $H), 'WriteOnly', 'Format32bppRgb'); [Runtime.InteropServices.Marshal]::Copy($Raw, 0, $d.Scan0, $Raw.Length); $b.UnlockBits($d)
    $b.Save((Join-Path $dir "live_$(Get-Date -Format HHmmss)_$Name.jpg"), [Drawing.Imaging.ImageFormat]::Jpeg); $b.Dispose()
  } catch {}
}
function Save-Stats($Watcher) {
  $o = [ordered]@{ id = $script:St.id; seq = (++$script:Seq); at = [Lookout]::Now(); players = @{}; rivals = @{}; plays = @(); hot = $script:St.hot; src = $script:Src }
  $side = @{}; foreach ($p in $script:Plays) { $side[[int]$p.n] = $p.side }; $named = { param($s) foreach ($n in @($script:ByPlay.Keys)) { if ($side[$n] -eq $s) { $script:ByPlay[$n] } } }
  $ids = @($script:St.players.Keys) + @(& $named 'home') | Where-Object { $_ } | Select-Object -Unique
  foreach ($id in $ids) { $p = @{}; if ($script:St.players[$id]) { foreach ($k in @($script:St.players[$id].Keys)) { $p[$k] = $script:St.players[$id][$k] } }; $p.name = $script:PlayerNames[$id]; $o.players[$id] = $p }
  $ids = @($script:St.rivals.Keys) + @(& $named 'away') | Where-Object { $_ } | Select-Object -Unique
  foreach ($id in $ids) { $p = @{}; if ($script:St.rivals[$id]) { foreach ($k in @($script:St.rivals[$id].Keys)) { $p[$k] = $script:St.rivals[$id][$k] } }; $p.name = $script:FoeNames[$id]; $o.rivals[$id] = $p }
  foreach ($n in $script:PlayBook.Keys) { $who = if ($script:ByPlay[$n]) { $script:ByPlay[$n] } else { $script:ByTag[$n] }; if ($script:Judged[$n] -or $who) { $o.plays += @{ n = $n; what = [string]$script:Judged[$n]; who = [string]$who } } }
  try { $f = Join-Path $Save 'auto_stats.json'; $t = "$f.tmp"; [IO.File]::WriteAllText($t, ($o | ConvertTo-Json -Depth 6 -Compress)); if ([IO.File]::Exists($f)) { [IO.File]::Copy($t, $f, $true); [IO.File]::Delete($t) } else { [IO.File]::Move($t, $f) } } catch {}
}
function Update-Plays($Feed) { foreach ($p in @($Feed)) { if (-not $p) { continue }; $n = [int]$p.n; if (-not $script:PlayBook.ContainsKey($n)) { $script:PlayBook[$n] = $p } }; $script:Plays = @($script:PlayBook.Keys | Sort-Object | ForEach-Object { $script:PlayBook[$_] }) }
function Start-StatsLoop($Job, [int]$Parent) {
  Start-LiveRead $Job; $script:St.id = $Job.id; $script:Mode = $Job.mode; $script:PlayBook = @{}; $script:Plays = @(); $script:LivePics = 0; $script:Src = @{ strip = 0; wall = 0; box = 0 }
  $mine = New-WallList @($Job.lineup | ForEach-Object { @{ n = $_.n; id = $_.id } }); $theirs = New-WallList $(if ($Job.foes) { @($Job.foes | ForEach-Object { @{ n = $_.n; id = $_.id } }) } else { @($Job.opp | ForEach-Object { @{ n = $_; id = '' } }) }); $tally = New-Object Tally
  $g = Get-Game; $eye = $null; if ($g -and $Job.mode -eq 'ct') { $eye = New-Object Lookout $g.Id; $eye.Start() }
  $stamp = ''; $state = ''; $bannerAt = 0; $wallAt = 0; $shownWall = 0; $shownStrip = 0; $told = @{}; $f = Join-Path $Save 'auto_status.json'
  Write-Log "stats reader started, $($mine.n.Count) names, shot tracking $([bool]$eye)"; Save-Stats $eye
  while ($true) {
    if ((Test-Stop) -or -not (Get-Process -Id $Parent -ErrorAction SilentlyContinue)) { break }
    try { $i = Get-Item -LiteralPath $f -ErrorAction Stop; $s2 = "$($i.LastWriteTimeUtc.Ticks)/$($i.Length)"; if ($s2 -ne $stamp) { $j = [IO.File]::ReadAllText($f) | ConvertFrom-Json; $stamp = $s2; if ($j.id -and $j.id -ne $Job.id) { break }; $state = $j.state; if (@($j.view).Count -eq 4) { $box = [double[]]@($j.view); [Cam]::View = $box; [Win]::View = $box }; $script:St.home = $j.home; $script:St.away = $j.away; Update-Plays $j.feed; if ($j.done) { break } } } catch {}
    if ($state -ne 'playing') { Wait-Ms 700; continue }
    if (-not (Test-Game)) { break }; if (-not $g -or $g.HasExited) { $g = Get-Game; if (-not $g) { Wait-Ms 900; continue } }
    $h = [Cam]::Front($g.Id); if ($h -eq [IntPtr]::Zero) { Wait-Ms 700; continue }; $new = $false; $now = [Lookout]::Now(); $size = [Cam]::Size($h); if (-not $size) { Wait-Ms 700; continue }; $size[1] = [Cam]::Tall($h)
    # 1. the scoring strip, the surest source: who scored, points, field goals
    $b = $null; $z = $null
    try {
      $b = [Win]::Area($h, .34, .815, .66, .945); if ($b) { $z = [Win]::Part($b, 0, 0, 1, 1, $(if ($size[1] -ge 1300) { 2 } else { 3 })); $hit = Read-ScoreStrip @(Read-Words $z .34 .815 .32 .13)
        if ($hit) { $script:Src.strip++; $new = $true; $null = Set-Scorer $hit.id $hit.pts $now $hit.side; if ($shownStrip -lt 3) { $shownStrip++; Save-LivePicture ([Win]::Raw($b)) $b.Width $b.Height 'strip' } } }
    } catch { if (-not $told.strip) { $told.strip = 1; Write-Log "strip: $($_.Exception.Message)" } } finally { if ($z) { $z.Dispose() }; if ($b) { $b.Dispose() } }
    # 2. the screen on the arena wall: points, assists, rebounds and blocks of the five on the court
    try {
      $d = $null; $raw = [Cam]::Grab($h, .27, 0, .76, .13, 0, 0, [ref]$d)
      if ($raw) { $rows = [Wall]::Read($raw, $d[0], $d[1], $size[1], $mine.n, $theirs.n); if ($rows.Count) {
          $script:Src.wall += $rows.Count; Set-WallSides $rows $mine $theirs; $a1 = Add-WallRows $rows $mine $tally $now; $a2 = Add-WallRows $rows $mine $tally $now $theirs
          if ($a2) { $new = $true; foreach ($id in @($theirs.id | Where-Object { $_ } | Select-Object -Unique)) { foreach ($k in 'pts', 'reb', 'ast', 'blk') { $v = $tally.Get("o:$id/$k"); if (-not $v -or ($k -eq 'pts' -and $null -ne $script:St.away -and $v -gt $script:St.away)) { continue }; if (-not $script:St.rivals[$id]) { $script:St.rivals[$id] = @{ name = $script:FoeNames[$id] } }; if ([int]$script:St.rivals[$id][$k] -lt $v) { $script:St.rivals[$id][$k] = $v } } } }
          if ($a1) { $new = $true; foreach ($id in @($mine.id | Select-Object -Unique)) { foreach ($k in 'pts', 'reb', 'ast', 'blk') { $v = $tally.Get("$id/$k"); if (-not $v) { continue }; if ($k -eq 'pts' -and $null -ne $script:St.home -and $v -gt $script:St.home) { continue }; if (-not $script:St.players[$id]) { $script:St.players[$id] = @{ name = $script:PlayerNames[$id] } }; if ([int]$script:St.players[$id][$k] -lt $v) { $script:St.players[$id][$k] = $v } } }; Write-Log "wall: $(@($rows | Where-Object { $_.Mine } | ForEach-Object { $mine.n[$_.Name] + ' ' + ($_.Cell -join ' ') }) -join ', ')" }
          if ($rows.Count -ge 2 -and $shownWall -lt 6 -and $now - $wallAt -gt 40000) { $shownWall++; $wallAt = $now; Save-LivePicture $raw $d[0] $d[1] 'wall' } } }
    } catch { if (-not $told.wall) { $told.wall = 1; Write-Log "wall: $($_.Exception.Message)" } }
    # 3. the player panel at the top right
    if ($now -gt $bannerAt) { $bannerAt = $now + 1100; $b = $null; try { $b = [Win]::Area($h, 0, 0, 1, 1); if ($b) { $k = $script:St.players | ConvertTo-Json -Depth 4 -Compress; Read-LiveBanner $b; if (($script:St.players | ConvertTo-Json -Depth 4 -Compress) -ne $k) { $new = $true } } } catch { if (-not $told.panel) { $told.panel = 1; Write-Log "panel: $($_.Exception.Message)" } } finally { if ($b) { $b.Dispose() } } }
    # 4. threes of both sides: where did the shooter stand? The game never puts four on the board at once, so a jump of four is two baskets.
    if ($eye) { foreach ($p in $script:Plays) { $n = [int]$p.n; if ($p.pts -notin 3, 4 -or $script:Judged.ContainsKey($n)) { continue }
        if ($p.side -ne 'home') {
          $why = ''; $key = $null; $v = $eye.Foe.JudgeFoe([long]$p.t, [long]$p.gap, [ref]$why, [ref]$key); if (-not $v) { $v = 'unsure' }; $who = ''; if ($key) { $who = Read-Tag $eye.Foe.Tags($key.T - 1300, $key.T) $theirs }
          if ($who -and $script:ByPlay[$n] -and $script:ByPlay[$n] -ne $who) { if ($v -eq 'four') { $v = 'unsure' }; $why += ", but the ring was on $($script:FoeNames[$who])"; $who = '' }; if ($who) { $script:ByTag[$n] = $who }
          $script:Judged[$n] = $v; $new = $true; Write-Log "their shot $n $($p.clk): $v ($why, name '$($script:FoeNames[$who])', $($eye.Foe.Seen) of $($eye.Foe.Frames) pictures with a ring)$($eye.Error)"
          if ($eye.FoeSnap -and [math]::Abs($eye.FoeAt - $p.t) -lt 7000) { Save-LivePicture $eye.FoeSnap 1280 720 "foe_$v" }; continue }
        $why = ''; $v = $eye.Trail.Judge([long]$p.t, [long]$p.gap, [ref]$why); if (-not $v) { $v = 'unsure' }; $script:Judged[$n] = $v; $new = $true; Write-Log "shot $n $($p.clk): $v ($why, $($eye.Trail.Seen) of $($eye.Trail.Frames) pictures with a player)$($eye.Error)"
        if ($eye.Snap -and [math]::Abs($eye.SnapAt - $p.t) -lt 7000) { Save-LivePicture $eye.Snap 1280 720 "shot_$v" } } }
    if ($new) { Save-Stats $eye }
    Wait-Ms $(if ($script:Plays.Count -and $now - $script:Plays[-1].t -lt 7000) { 140 } else { 320 })
  }
  if ($eye) { $eye.Stop() }; Save-Stats $eye; Write-Log "stats reader stopped: strip $($script:Src.strip), wall rows $($script:Src.wall)"
}
