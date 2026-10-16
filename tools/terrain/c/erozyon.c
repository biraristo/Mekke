/*
 * Damla tabanlı su erozyonu (hydraulic erosion), Sebastian Lague'nin anlatımından uyarlanmıştır (MIT).
 * Her damla arazide eğimden aşağı akar, hızlandıkça toprak söker, yavaşlayınca bırakır.
 * Sonuç: dallanan dere yatakları, keskinleşen sırtlar, dağ eteklerinde birikinti yelpazeleri.
 *
 * Kullanım: erozyon girdi.f32 çıktı.f32 genişlik yükseklik hücre_m damla_sayısı tohum [maske.u8]
 *   girdi/çıktı: satır satır float32 yükseklik (metre); hücre_m: ızgara adımı (metre)
 *   maske (isteğe bağlı): 0 = dokunma (ör. Kâbe çevresi), 255 = tam erozyon
 */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
static int W, H; static float *h; static unsigned char *mask;
static unsigned int seed = 1;
static float rnd(void) { seed = seed * 1664525u + 1013904223u; return (seed >> 8) / 16777216.0f; }
typedef struct { float h, gx, gy; } HG;
static HG hg(float x, float y) {
  int ix = (int)x, iy = (int)y; float u = x - ix, v = y - iy; int i = iy * W + ix;
  float a = h[i], b = h[i + 1], c = h[i + W], d = h[i + W + 1];
  HG r; r.gx = (b - a) * (1 - v) + (d - c) * v; r.gy = (c - a) * (1 - u) + (d - b) * u;
  r.h = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v; return r;
}
#define RAD 3
static int bn[2 * RAD + 1][2 * RAD + 1]; static float bw[2 * RAD + 1][2 * RAD + 1];
int main(int argc, char **argv) {
  if (argc < 8) { fprintf(stderr, "kullanım: erozyon girdi cikti W H hucre_m damla tohum [maske]\n"); return 1; }
  W = atoi(argv[3]); H = atoi(argv[4]); float cell = atof(argv[5]); long N = atol(argv[6]); seed = atoi(argv[7]);
  h = malloc(sizeof(float) * W * H); FILE *f = fopen(argv[1], "rb"); if (!f || fread(h, 4, W * H, f) != (size_t)(W * H)) { fprintf(stderr, "girdi okunamadı\n"); return 1; } fclose(f);
  mask = NULL; if (argc > 8) { mask = malloc(W * H); f = fopen(argv[8], "rb"); fread(mask, 1, W * H, f); fclose(f); }
  for (int i = 0; i < W * H; i++) h[i] /= cell;           // yükseklik hücre biriminde: eğim boyutsuz olsun
  float wsum = 0; for (int y = -RAD; y <= RAD; y++) for (int x = -RAD; x <= RAD; x++) { float d = sqrtf(x * x + y * y); float w = fmaxf(0, RAD - d); bw[y + RAD][x + RAD] = w; wsum += w; }
  for (int y = 0; y <= 2 * RAD; y++) for (int x = 0; x <= 2 * RAD; x++) bw[y][x] /= wsum;
  const float inertia = 0.05f, capF = 4.0f, minSlope = 0.01f, depS = 0.3f, eroS = 0.3f, evap = 0.012f, grav = 4.0f; const int life = 64;
  for (long n = 0; n < N; n++) {
    float px = 1 + rnd() * (W - 3), py = 1 + rnd() * (H - 3), dx = 0, dy = 0, sp = 1, water = 1, sed = 0;
    for (int it = 0; it < life; it++) {
      int ix = (int)px, iy = (int)py; float ox = px - ix, oy = py - iy; HG g = hg(px, py);
      dx = dx * inertia - g.gx * (1 - inertia); dy = dy * inertia - g.gy * (1 - inertia);
      float len = sqrtf(dx * dx + dy * dy); if (len < 1e-6f) break; dx /= len; dy /= len;
      float nx = px + dx, ny = py + dy; if (nx < 1 || ny < 1 || nx >= W - 2 || ny >= H - 2) break;
      float nh = hg(nx, ny).h, dh = nh - g.h;
      float cap = fmaxf(-dh * sp * water * capF, minSlope);
      int i = iy * W + ix; float m = mask ? mask[i] / 255.0f : 1.0f;
      if (sed > cap || dh > 0) {   // bırak: dört köşeye ağırlıklı
        float amt = dh > 0 ? fminf(dh, sed) : (sed - cap) * depS; sed -= amt;
        h[i] += amt * (1 - ox) * (1 - oy); h[i + 1] += amt * ox * (1 - oy); h[i + W] += amt * (1 - ox) * oy; h[i + W + 1] += amt * ox * oy;
      } else {                     // sök: fırça yarıçapında
        float amt = fminf((cap - sed) * eroS, -dh) * m;
        for (int by = -RAD; by <= RAD; by++) for (int bx = -RAD; bx <= RAD; bx++) {
          int x = ix + bx, y = iy + by; if (x < 0 || y < 0 || x >= W || y >= H) continue; float w = bw[by + RAD][bx + RAD]; if (w <= 0) continue;
          int k = y * W + x; float e = fminf(h[k], amt * w); h[k] -= e; sed += e; }
      }
      sp = sqrtf(fmaxf(0, sp * sp + dh * grav)); water *= (1 - evap); px = nx; py = ny;
    }
    if ((n & 0xFFFFF) == 0 && n) fprintf(stderr, "  %ld / %ld damla\n", n, N);
  }
  for (int i = 0; i < W * H; i++) h[i] *= cell;
  f = fopen(argv[2], "wb"); fwrite(h, 4, W * H, f); fclose(f); return 0;
}
