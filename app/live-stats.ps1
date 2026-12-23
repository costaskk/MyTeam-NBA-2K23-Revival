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
  public class Row { public int Name; public double Fit, Next, Y; public int[] Cell = new int[5]; public double[] Sure = new double[5]; public bool Mine; }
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
        Row r = new Row(); r.Y = (top + foot) / 2.0 / H; if (!Who(c[i].X, pitch, top, foot, mine, other, r)) continue;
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
  public long T; public bool Seen; public double X, Y, Bar; public int Side = -1; public int Panel;   // Side: 1 behind the green line, 0 in front of it, -1 unknown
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
  // Follows several lines from the feet towards the far basket and looks for the thin green line.
  static int Behind(byte[] p, int W, int H, Spot s) {
    double[] off = { -2.4, -1.7, -1.1, 1.1, 1.7, 2.4 }; int hit = 0, clear = 0; double hoopY = H * .185, run = Math.Max(1, s.Y - hoopY);
    if (run < 30) return 0; double last = -1;
    foreach (double o in off) {
      double x0 = s.X + o * s.Bar, x1 = W * .47 + (x0 - W * .47) * .25, y0 = s.Y, len = Math.Sqrt((x1 - x0) * (x1 - x0) + run * run); if (x0 < 6 || x0 > W - 6) continue;
      int streak = 0, floor = 0, seen = 0; double found = -1; int before = -99;
      for (double d = 0; d < len; d += .5) {
        int x = (int)(x0 + (x1 - x0) * d / len), y = (int)(y0 - run * d / len); if (x < 3 || x >= W - 3 || y < 60) break; int e = Green(p, (y * W + x) * 4), i = (y * W + x) * 4;
        if (e < -6 && p[i + 2] > 120) floor++; seen++;
        if (e > 14 && p[i + 1] > 105) streak++; else { if (streak >= 2 && streak <= 18 && d - before > 8 && found < 0 && Thin(p, W, H, x, y + streak / 4)) found = y; if (streak > 18) before = (int)d; streak = 0; }
      }
      if (seen > 0 && floor > seen * .2) { if (found >= 0) { if (last < 0 || Math.Abs(found - last) < s.Bar * 1.1 + 12) hit++; last = found; } else clear++; }
    }
    if (hit >= 3 && hit > clear) return 1; if (clear >= 3 && clear > hit) return 0; return -1;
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
}
// The last seconds of play. Judge says whether the shot that changed the score at time t came from behind the four-point line.
public class Trail {
  readonly List<Spot> L = new List<Spot>(); public int Frames, Seen;
  public void Add(Spot s) { lock (L) { L.Add(s); Frames++; if (s.Seen) Seen++; while (L.Count > 90) L.RemoveAt(0); } }
  public string Judge(long t, out string why) {
    lock (L) {
      long shot = 0; for (int i = 1; i < L.Count; i++) if (L[i].T > t - 5200 && L[i].T < t - 150 && L[i].Panel != 0 && L[i].Panel != L[i - 1].Panel && (L[i - 1].Panel == 0 || shot == 0 || L[i].T - shot > 900)) shot = L[i].T;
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
  // w = 0 keeps the size on the screen. The size that came out is in got.
  public static byte[] Grab(IntPtr h, double x0, double y0, double x1, double y1, int w, int t, out int[] got) {
    got = null; int[] z = Size(h); PT p = new PT(); if (z == null || !ClientToScreen(h, ref p)) return null; int sx = p.X + (int)(x0 * z[0]), sy = p.Y + (int)(y0 * z[1]), sw = (int)((x1 - x0) * z[0]), sh = (int)((y1 - y0) * z[1]); if (w < 1) { w = sw; t = sh; }
    IntPtr scr = GetDC(IntPtr.Zero), dc = CreateCompatibleDC(scr), bits, bmp, old; BI i = new BI(); i.Size = 40; i.W = w; i.H = -t; i.Planes = 1; i.Bits = 32; bmp = CreateDIBSection(scr, ref i, 0, out bits, IntPtr.Zero, 0);
    try { if (bmp == IntPtr.Zero) return null; old = SelectObject(dc, bmp); SetStretchBltMode(dc, 3); bool ok = StretchBlt(dc, 0, 0, w, t, scr, sx, sy, sw, sh, 0x00CC0020); byte[] o = new byte[w * t * 4]; if (ok) Marshal.Copy(bits, o, 0, o.Length); SelectObject(dc, old); got = new int[] { w, t }; return ok ? o : null; }
    finally { if (bmp != IntPtr.Zero) DeleteObject(bmp); DeleteDC(dc); ReleaseDC(IntPtr.Zero, scr); }
  }
}
// Looks at the court five times a second in its own thread, so reading text never makes it miss a shot.
public class Lookout {
  public readonly Trail Trail = new Trail(); public byte[] Snap; public long SnapAt; public string Error = ""; volatile bool stop; readonly int pid; int panel;
  public Lookout(int gamePid) { pid = gamePid; }
  public static long Now() { return (DateTime.UtcNow.Ticks - 621355968000000000L) / 10000; }
  public void Start() { Thread t = new Thread(Run); t.IsBackground = true; t.Priority = ThreadPriority.BelowNormal; t.Start(); }
  public void Stop() { stop = true; }
  void Run() {
    while (!stop) {
      long a = Now(); try { IntPtr h = Cam.Front(pid); int[] z; if (h != IntPtr.Zero) { byte[] p = Cam.Grab(h, 0, 0, 1, 1, 1280, 720, out z); if (p != null) { Spot s = Spot.Look(p, 1280, 720, a); Trail.Add(s); if (s.Panel != 0 && s.Panel != panel) { Snap = p; SnapAt = a; } panel = s.Panel; } } } catch (Exception e) { Error = e.Message; }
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
# Rows of one look at the wall. Players the job does not know are left out, and so is a surname that both of my players share.
function Add-WallRows($Rows, $Mine, $Tally, [long]$Ms) {
  $new = $false; $keys = 'pts', 'ast', 'reb', 'pf', 'blk'
  foreach ($r in $Rows) {
    if (-not $r.Mine) { continue }; $name = $Mine.n[$r.Name]; $ids = @(for ($i = 0; $i -lt $Mine.n.Count; $i++) { if ($Mine.n[$i] -eq $name) { $Mine.id[$i] } }) | Select-Object -Unique; if (@($ids).Count -ne 1 -or -not @($ids)[0]) { continue }
    for ($k = 0; $k -lt 5; $k++) { if ($Tally.See("$(@($ids)[0])/$($keys[$k])", $r.Cell[$k], $r.Sure[$k], $Ms, $(if ($k) { 1 } else { 4 }))) { $new = $true } }
  }
  $new
}

# ---------- the second process: auto.ps1 -Role stats ends up here, with its window and text functions already loaded ----------
$script:Seq = 0; $script:Judged = @{}; $script:ByPlay = @{}; $script:StripPts = @{}
# The strip under the players named a scorer. The newest basket of my side that has no name yet is that player's.
function Set-Scorer([string]$Id, [int]$Pts, [long]$Now) {
  $was = 0; if ($script:StripPts.ContainsKey($Id)) { $was = $script:StripPts[$Id] }; if ($Pts -le $was) { return $false }
  $script:StripPts[$Id] = $Pts; $q = @($script:Plays | Where-Object { $_.side -eq 'home' -and -not $script:ByPlay.ContainsKey([int]$_.n) -and $_.t -le $Now -and $Now - $_.t -lt 9000 }); if (-not $q.Count) { return $false }
  $p = $q[-1]; if ($p.pts -gt $Pts - $was -and $was) { return $false }; $script:ByPlay[[int]$p.n] = $Id; $true
}
function Get-Threes([string]$Id) { $t = 0; $f = 0; foreach ($n in $script:ByPlay.Keys) { if ($script:ByPlay[$n] -ne $Id) { continue }; $p = $script:PlayBook[$n]; if ($p.pts -lt 3) { continue }; if ($script:Judged[$n] -eq 'four' -or $p.pts -eq 4) { $f++ } elseif ($p.pts -eq 3) { $t++ } }; @{ tp = $t; fp = $f } }
function Save-LivePicture([byte[]]$Raw, [int]$W, [int]$H, [string]$Name) {
  try {
    if ($script:LivePics -ge 24) { return }; $script:LivePics++; $dir = Join-Path $Pics 'live'; New-Item -ItemType Directory -Force -Path $dir | Out-Null
    $old = @(Get-ChildItem $dir -Filter 'live_*.jpg' | Sort-Object LastWriteTime); if ($old.Count -ge 60) { $old | Select-Object -First ($old.Count - 59) | Remove-Item -Force }
    $b = New-Object Drawing.Bitmap $W, $H, ([Drawing.Imaging.PixelFormat]::Format32bppRgb); $d = $b.LockBits((New-Object Drawing.Rectangle 0, 0, $W, $H), 'WriteOnly', 'Format32bppRgb'); [Runtime.InteropServices.Marshal]::Copy($Raw, 0, $d.Scan0, $Raw.Length); $b.UnlockBits($d)
    $b.Save((Join-Path $dir "live_$(Get-Date -Format HHmmss)_$Name.jpg"), [Drawing.Imaging.ImageFormat]::Jpeg); $b.Dispose()
  } catch {}
}
function Save-Stats($Watcher) {
  $o = [ordered]@{ id = $script:St.id; seq = (++$script:Seq); at = [Lookout]::Now(); players = @{}; plays = @(); hot = $script:St.hot; src = $script:Src }
  $ids = @($script:St.players.Keys) + @($script:ByPlay.Values) | Select-Object -Unique
  foreach ($id in $ids) { $p = @{}; if ($script:St.players[$id]) { foreach ($k in @($script:St.players[$id].Keys)) { $p[$k] = $script:St.players[$id][$k] } }; $t = Get-Threes $id; if ($t.tp -or $p.tp) { $p.tp = $t.tp }; if ($t.fp) { $p.fp = $t.fp }; $p.name = $script:PlayerNames[$id]; $o.players[$id] = $p }
  foreach ($n in $script:PlayBook.Keys) { if ($script:Judged[$n] -or $script:ByPlay[$n]) { $o.plays += @{ n = $n; what = [string]$script:Judged[$n]; who = [string]$script:ByPlay[$n] } } }
  try { $f = Join-Path $Save 'auto_stats.json'; $t = "$f.tmp"; [IO.File]::WriteAllText($t, ($o | ConvertTo-Json -Depth 6 -Compress)); if ([IO.File]::Exists($f)) { [IO.File]::Copy($t, $f, $true); [IO.File]::Delete($t) } else { [IO.File]::Move($t, $f) } } catch {}
}
function Update-Plays($Feed) { foreach ($p in @($Feed)) { if (-not $p) { continue }; $n = [int]$p.n; if (-not $script:PlayBook.ContainsKey($n)) { $script:PlayBook[$n] = $p } }; $script:Plays = @($script:PlayBook.Keys | Sort-Object | ForEach-Object { $script:PlayBook[$_] }) }
function Start-StatsLoop($Job, [int]$Parent) {
  Start-LiveRead $Job; $script:St.id = $Job.id; $script:Mode = $Job.mode; $script:PlayBook = @{}; $script:Plays = @(); $script:LivePics = 0; $script:Src = @{ strip = 0; wall = 0; box = 0 }
  $mine = New-WallList @($Job.lineup | ForEach-Object { @{ n = $_.n; id = $_.id } }); $theirs = New-WallList @($Job.opp | ForEach-Object { @{ n = $_; id = '' } }); $tally = New-Object Tally
  $g = Get-Game; $eye = $null; if ($g -and $Job.mode -eq 'ct') { $eye = New-Object Lookout $g.Id; $eye.Start() }
  $stamp = ''; $state = ''; $bannerAt = 0; $wallAt = 0; $shownWall = 0; $shownStrip = 0; $told = @{}; $f = Join-Path $Save 'auto_status.json'
  Write-Log "stats reader started, $($mine.n.Count) names, shot tracking $([bool]$eye)"; Save-Stats $eye
  while ($true) {
    if ((Test-Stop) -or -not (Get-Process -Id $Parent -ErrorAction SilentlyContinue)) { break }
    try { $i = Get-Item -LiteralPath $f -ErrorAction Stop; $s2 = "$($i.LastWriteTimeUtc.Ticks)/$($i.Length)"; if ($s2 -ne $stamp) { $j = [IO.File]::ReadAllText($f) | ConvertFrom-Json; $stamp = $s2; if ($j.id -and $j.id -ne $Job.id) { break }; $state = $j.state; $script:St.home = $j.home; $script:St.away = $j.away; Update-Plays $j.feed; if ($j.done) { break } } } catch {}
    if ($state -ne 'playing') { Wait-Ms 700; continue }
    if (-not (Test-Game)) { break }; if (-not $g -or $g.HasExited) { $g = Get-Game; if (-not $g) { Wait-Ms 900; continue } }
    $h = [Cam]::Front($g.Id); if ($h -eq [IntPtr]::Zero) { Wait-Ms 700; continue }; $new = $false; $now = [Lookout]::Now(); $size = [Cam]::Size($h); if (-not $size) { Wait-Ms 700; continue }
    # 1. the scoring strip, the surest source: who scored, points, field goals
    $b = $null; $z = $null
    try {
      $b = [Win]::Area($h, .34, .815, .66, .945); if ($b) { $z = [Win]::Part($b, 0, 0, 1, 1, $(if ($size[1] -ge 1300) { 2 } else { 3 })); $hit = Read-ScoreStrip @(Read-Words $z .34 .815 .32 .13)
        if ($hit) { $script:Src.strip++; $new = $true; $null = Set-Scorer $hit.id $hit.pts $now; if ($shownStrip -lt 3) { $shownStrip++; Save-LivePicture ([Win]::Raw($b)) $b.Width $b.Height 'strip' } } }
    } catch { if (-not $told.strip) { $told.strip = 1; Write-Log "strip: $($_.Exception.Message)" } } finally { if ($z) { $z.Dispose() }; if ($b) { $b.Dispose() } }
    # 2. the screen on the arena wall: points, assists, rebounds and blocks of the five on the court
    try {
      $d = $null; $raw = [Cam]::Grab($h, .27, 0, .76, .13, 0, 0, [ref]$d)
      if ($raw) { $rows = [Wall]::Read($raw, $d[0], $d[1], $size[1], $mine.n, $theirs.n); if ($rows.Count) {
          $script:Src.wall += $rows.Count; if (Add-WallRows $rows $mine $tally $now) { $new = $true; foreach ($id in @($mine.id | Select-Object -Unique)) { foreach ($k in 'pts', 'reb', 'ast', 'blk') { $v = $tally.Get("$id/$k"); if (-not $v) { continue }; if ($k -eq 'pts' -and $null -ne $script:St.home -and $v -gt $script:St.home) { continue }; if (-not $script:St.players[$id]) { $script:St.players[$id] = @{ name = $script:PlayerNames[$id] } }; if ([int]$script:St.players[$id][$k] -lt $v) { $script:St.players[$id][$k] = $v } } }; Write-Log "wall: $(@($rows | Where-Object { $_.Mine } | ForEach-Object { $mine.n[$_.Name] + ' ' + ($_.Cell -join ' ') }) -join ', ')" }
          if ($rows.Count -ge 2 -and $shownWall -lt 6 -and $now - $wallAt -gt 40000) { $shownWall++; $wallAt = $now; Save-LivePicture $raw $d[0] $d[1] 'wall' } } }
    } catch { if (-not $told.wall) { $told.wall = 1; Write-Log "wall: $($_.Exception.Message)" } }
    # 3. the player panel at the top right
    if ($now -gt $bannerAt) { $bannerAt = $now + 1100; $b = $null; try { $b = [Win]::Shot($h); if ($b) { $k = $script:St.players | ConvertTo-Json -Depth 4 -Compress; Read-LiveBanner $b; if (($script:St.players | ConvertTo-Json -Depth 4 -Compress) -ne $k) { $new = $true } } } catch { if (-not $told.panel) { $told.panel = 1; Write-Log "panel: $($_.Exception.Message)" } } finally { if ($b) { $b.Dispose() } } }
    # 4. threes from my side: where did the shooter stand?
    if ($eye) { foreach ($p in $script:Plays) { $n = [int]$p.n; if ($p.side -ne 'home' -or $p.pts -notin 3, 4 -or $script:Judged.ContainsKey($n)) { continue }
        if ($p.pts -eq 4) { $script:Judged[$n] = 'four'; $new = $true; continue }; $why = ''; $v = $eye.Trail.Judge([long]$p.t, [ref]$why); if (-not $v) { $v = 'unsure' }; $script:Judged[$n] = $v; $new = $true; Write-Log "shot $n $($p.clk): $v ($why, $($eye.Trail.Seen) of $($eye.Trail.Frames) pictures with a player)$($eye.Error)"
        if ($eye.Snap -and [math]::Abs($eye.SnapAt - $p.t) -lt 7000) { Save-LivePicture $eye.Snap 1280 720 "shot_$v" } } }
    if ($new) { Save-Stats $eye }
    Wait-Ms $(if ($script:Plays.Count -and $now - $script:Plays[-1].t -lt 7000) { 140 } else { 320 })
  }
  if ($eye) { $eye.Stop() }; Save-Stats $eye; Write-Log "stats reader stopped: strip $($script:Src.strip), wall rows $($script:Src.wall)"
}
