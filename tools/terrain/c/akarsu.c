/*
 * Akarsu gücü yasasıyla arazi evrimi (stream power law, Braun & Willett 2013 örtük çözümü).
 * Dağlarda dallanan vadiler ve keskin sırtlar oluşturur; vadi tabanı (maske=0) taban seviyesi olarak sabit kalır.
 * Kullanım: akarsu girdi.f32 cikti.f32 W H hucre_m adim K m kd maske.u8
 *   K: aşınma katsayısı, m: alan üssü (0.4–0.5), kd: yamaç yayınımı (m²/adım); maske 255 = aşınabilir
 */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
static int W, H, N; static float *h; static unsigned char *mk;
static int *rcv, *stk, *ndon, *don, *off; static float *A, *dist;
/* çukurları doldur (öncelik taşması), sonra her hücre için en dik iniş komşusu */
typedef struct { float h; int i; } Q; static Q *hp; static int hn;
static void push(float v, int i) { int k = hn++; hp[k].h = v; hp[k].i = i; while (k && hp[(k - 1) / 2].h > hp[k].h) { Q t = hp[k]; hp[k] = hp[(k - 1) / 2]; hp[(k - 1) / 2] = t; k = (k - 1) / 2; } }
static Q pop(void) { Q r = hp[0]; hp[0] = hp[--hn]; int k = 0; for (;;) { int a = 2 * k + 1, b = a + 1, m = k; if (a < hn && hp[a].h < hp[m].h) m = a; if (b < hn && hp[b].h < hp[m].h) m = b; if (m == k) break; Q t = hp[k]; hp[k] = hp[m]; hp[m] = t; k = m; } return r; }
static const int DX[8] = {1, -1, 0, 0, 1, 1, -1, -1}, DY[8] = {0, 0, 1, -1, 1, -1, 1, -1};
static void fill(void) {
  static unsigned char *seen = 0; if (!seen) seen = malloc(N); for (int i = 0; i < N; i++) seen[i] = 0; hn = 0;
  for (int i = 0; i < N; i++) { int x = i % W, y = i / W; if (x == 0 || y == 0 || x == W - 1 || y == H - 1 || !mk[i]) { push(h[i], i); seen[i] = 1; } }
  while (hn) { Q q = pop(); int x = q.i % W, y = q.i / W;
    for (int d = 0; d < 8; d++) { int nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; int j = ny * W + nx; if (seen[j]) continue; seen[j] = 1;
      if (h[j] <= q.h) h[j] = q.h + 1e-3f; push(h[j], j); } }
}
int main(int argc, char **argv) {
  if (argc < 11) { fprintf(stderr, "kullanım\n"); return 1; }
  W = atoi(argv[3]); H = atoi(argv[4]); N = W * H; float cell = atof(argv[5]); int steps = atoi(argv[6]); float K = atof(argv[7]), m = atof(argv[8]), kd = atof(argv[9]);
  h = malloc(4 * N); mk = malloc(N); FILE *f = fopen(argv[1], "rb"); if (fread(h, 4, N, f) != (size_t)N) return 2; fclose(f); f = fopen(argv[10], "rb"); if (fread(mk, 1, N, f) != (size_t)N) return 3; fclose(f);
  rcv = malloc(4 * N); stk = malloc(4 * N); ndon = malloc(4 * N); don = malloc(4 * N * 8); off = malloc(4 * N); A = malloc(4 * N); dist = malloc(4 * N); hp = malloc(sizeof(Q) * N);
  float *t = malloc(4 * N);
  for (int s = 0; s < steps; s++) {
    fill();
    for (int i = 0; i < N; i++) { rcv[i] = i; dist[i] = 1; ndon[i] = 0; if (!mk[i]) continue; int x = i % W, y = i / W; float best = 0;
      for (int d = 0; d < 8; d++) { int nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; int j = ny * W + nx; float L = (d < 4 ? 1.f : 1.41421f) * cell, sl = (h[i] - h[j]) / L; if (sl > best) { best = sl; rcv[i] = j; dist[i] = L; } } }
    for (int i = 0; i < N; i++) if (rcv[i] != i) { int r = rcv[i]; don[r * 8 + ndon[r]++] = i; }
    int ns = 0; for (int i = 0; i < N; i++) if (rcv[i] == i) { int top = ns; stk[ns++] = i; for (int k = top; k < ns; k++) { int c = stk[k]; for (int q = 0; q < ndon[c]; q++) stk[ns++] = don[c * 8 + q]; } }
    for (int i = 0; i < N; i++) A[i] = cell * cell;
    for (int k = N - 1; k >= 0; k--) { int i = stk[k]; if (rcv[i] != i) A[rcv[i]] += A[i]; }
    for (int k = 0; k < N; k++) { int i = stk[k], r = rcv[i]; if (r == i || !mk[i]) continue; float F = K * powf(A[i], m) / dist[i]; h[i] = (h[i] + F * h[r]) / (1 + F); }
    if (kd > 0) { for (int i = 0; i < N; i++) t[i] = h[i];
      for (int y = 1; y < H - 1; y++) for (int x = 1; x < W - 1; x++) { int i = y * W + x; if (!mk[i]) continue; t[i] = h[i] + kd / (cell * cell) * (h[i - 1] + h[i + 1] + h[i - W] + h[i + W] - 4 * h[i]); }
      for (int i = 0; i < N; i++) h[i] = t[i]; }
    if (s % 20 == 0) fprintf(stderr, "  adım %d/%d\n", s, steps);
  }
  /* son akış alanı da yazılır (boyamada su yolları için): cikti.f32 + ".alan" */
  f = fopen(argv[2], "wb"); fwrite(h, 4, N, f); fclose(f);
  char p[512]; snprintf(p, sizeof p, "%s.alan", argv[2]); f = fopen(p, "wb"); fwrite(A, 4, N, f); fclose(f); return 0;
}
