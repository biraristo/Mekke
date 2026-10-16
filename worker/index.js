/*
 * Mekke 600+ — ortak giriş (oda) sunucusu. Cloudflare Worker + Durable Object.
 * /oda/1234 adresine WebSocket ile bağlanan herkes aynı odadadır; sunucu yalnız konum ve yön aktarır.
 * Kişisel veri tutulmaz ve kaydedilmez: isim yok, hesap yok; bağlantı kapanınca iz kalmaz.
 * Diğer bütün istekler ./site klasöründeki dosyalara gider (assets).
 */
export default {
  async fetch(req, env) {
    const m = new URL(req.url).pathname.match(/^\/oda\/(\d{4})$/);
    if (m) {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('Bu adres WebSocket bekler.', { status: 426 });
      return env.ODA.get(env.ODA.idFromName(m[1])).fetch(req);
    }
    return env.ASSETS.fetch(req);
  },
};

const RENK = ['#e6a53a', '#4aa3d8', '#5fb07a', '#d86a6a', '#a46ad8', '#e9d3a8', '#3fc1b0', '#f08ac0'];

export class Oda {
  constructor(state) { this.state = state; }
  async fetch() {
    const socks = this.state.getWebSockets();
    if (socks.length >= 40) return new Response('Oda dolu (40 kişi).', { status: 429 });
    const used = new Set(socks.map(s => (s.deserializeAttachment() || {}).no));
    let no = 1; while (used.has(no)) no++;
    const [c, s] = Object.values(new WebSocketPair());
    this.state.acceptWebSocket(s);
    s.serializeAttachment({ no, renk: RENK[(no - 1) % RENK.length] });
    s.send(JSON.stringify({ t: 'hos', no, renk: RENK[(no - 1) % RENK.length], n: socks.length + 1 }));
    return new Response(null, { status: 101, webSocket: c });
  }
  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > 200) return;
    let d; try { d = JSON.parse(msg); } catch (e) { return; }
    const a = ws.deserializeAttachment() || {};
    const num = v => (Number.isFinite(+v) ? Math.round(+v * 10) / 10 : 0);
    const out = JSON.stringify({ t: 'p', no: a.no, renk: a.renk, x: num(d.x), z: num(d.z), r: num(d.r), k: d.k ? 1 : 0, w: num(d.w), b: d.b === 'medine' ? 'medine' : 'mekke' });   // b: hangi bölgede
    for (const o of this.state.getWebSockets()) if (o !== ws) { try { o.send(out); } catch (e) {} }
  }
  webSocketClose(ws) { this.bye(ws); }
  webSocketError(ws) { this.bye(ws); }
  bye(ws) {
    const a = ws.deserializeAttachment() || {};
    for (const o of this.state.getWebSockets()) if (o !== ws) { try { o.send(JSON.stringify({ t: 'git', no: a.no })); } catch (e) {} }
  }
}
