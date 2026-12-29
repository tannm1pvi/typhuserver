// Một phòng chơi = một Durable Object. Server giữ ván cờ, tung xúc xắc và kiểm tra luật;
// trình duyệt chỉ gửi yêu cầu ("tung", "mua"...) rồi vẽ lại trạng thái nhận được.
import { DurableObject } from 'cloudflare:workers';
import { newGame, act, ai, actor, raise, setMode, ANY, MODES, N, useRandom } from './engine.js';

useRandom(() => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296);

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';         // bỏ I, O, 0, 1 cho dễ đọc
export const CODE = /^[A-HJ-NP-Z2-9]{5}$/;
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map(b => ABC[b % 32]).join('');
const pick = (v, l, d) => l.includes(v) ? v : d;
export const cleanOpts = o => ({
  seats: pick(o?.seats, [2, 3, 4], 4), fill: o?.fill !== false, turn: pick(o?.turn, [30, 60, 90, 120], 60),
  limit: pick(o?.limit, [0, 25, 40], 0), mode: pick(o?.mode, ['std', 'quick'], 'std'), open: !!o?.open, auto: false
});
const cleanName = s => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N}\p{M} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Khách';

const BOTS = ['Cô Sen', 'Chú Lân', 'Dì Mây', 'Bác Tư'];
const S = 1e3, OFFER = 25 * S, BID = 20 * S, LATE = 1.2 * S;
const GONE = 45 * S;            // rớt mạng quá lâu thì máy chơi thay
const EMPTY = 10 * 60 * S;      // không còn ai nối mạng: giữ ván 10 phút rồi xóa phòng
const WAIT_DROP = 30 * S;       // rớt mạng ở phòng chờ quá 30 giây thì mất chỗ
const HEART = 10 * 60 * S;
const TYPES = /^(roll|pay|pass|buy|skip|bid|fold|build|sell|mort|free|settle|quit|place|offer|yes|no|end|auto)$/;

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.R = null; this.al = 0; this.tm = 0;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      this.R = await ctx.storage.get('room') || null;
      this.al = await ctx.storage.getAlarm() || 0;
      // object vừa thức dậy: khớp lại ai đang thật sự nối mạng
      if (this.R) for (const s of this.R.seats) if (!s.bot) { const on = !!this.sock(s.tok); if (s.on && !on) s.off = Date.now(); s.on = on; }
    });
  }

  /* ---------- phòng ---------- */
  async create(code, opts) {
    if (this.R) return false;
    this.R = { code, opts, phase: 'wait', seats: [], host: '', G: null, seq: 0, at: 0, startAt: 0, born: Date.now() };
    await this.save(); this.plan();
    return true;
  }
  save() { return this.ctx.storage.put('room', this.R); }
  sock(tok) { return this.ctx.getWebSockets().find(w => w.readyState === 1 && w.deserializeAttachment()?.tok === tok); }
  humans() { return this.R.seats.filter(s => !s.bot && s.on); }
  async destroy() {
    clearTimeout(this.tm);
    for (const w of this.ctx.getWebSockets()) try { w.close(4004, 'Phòng đã đóng'); } catch {}
    const { code } = this.R; this.R = null; this.al = 0;
    await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll();
    await this.tell(l => l.del(code));
  }
  async tell(f) { try { await f(this.env.LOBBY.get(this.env.LOBBY.idFromName('main'))); } catch (e) { console.error('lobby', e); } }
  announce() {
    const { R } = this, n = R.seats.length;
    if (!R.opts.open) return;
    const { seats, mode, turn, limit, auto } = R.opts;
    return this.tell(l => R.phase === 'wait' && n ? l.set({ code: R.code, host: R.seats.find(s => s.tok === R.host)?.n || '', n, seats, mode, turn, limit, auto }) : l.del(R.code));
  }

  /* ---------- kết nối ---------- */
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    if (this.ctx.getWebSockets().length > 24) return new Response('Phong qua dong', { status: 503 });
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  bye(ws, code, m) { this.send(ws, { t: 'bye', code, m }); try { ws.close(code, 'bye'); } catch {} }
  send(ws, d) { try { ws.send(JSON.stringify(d)); } catch {} }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 4000) return ws.close(1009, 'qua dai');
    const now = Date.now(), r = ws.rate || (ws.rate = { t: now, n: 0 });      // chống gửi dồn dập
    if (now - r.t > 5 * S) { r.t = now; r.n = 0; }
    if (++r.n > 60) return ws.close(1008, 'gui qua nhanh');
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (!this.R) return this.bye(ws, 4004, 'Phòng này không tồn tại hoặc đã đóng.');
    if (m.t === 'hi') return this.join(ws, m);
    const tok = ws.deserializeAttachment()?.tok, i = this.R.seats.findIndex(s => !s.bot && s.tok === tok);
    if (!tok || i < 0) return;
    const { R } = this, seat = R.seats[i], host = tok === R.host;
    if (m.t === 'leave') return this.leave(ws, i);
    if (m.t === 'start' && host && R.phase === 'wait') return this.start(ws);
    if (m.t === 'again' && host && R.phase === 'over') return this.again();
    if (m.t === 'kick' && host && R.phase === 'wait' && R.seats[m.i] && m.i !== i) {
      const w = this.sock(R.seats[m.i].tok); R.seats.splice(m.i, 1);
      if (w) { w.serializeAttachment(null); this.bye(w, 4003, 'Chủ phòng đã mời bạn ra.'); }
      return this.changed();
    }
    if (R.phase !== 'play') return;
    if (m.t === 'back' && seat.auto) { this.wake(i); return this.changed(); }
    if (m.t === 'act') return this.request(ws, i, m.a);
  }

  async join(ws, m) {
    const { R } = this, tok = typeof m.tok === 'string' && /^[\w-]{16,64}$/.test(m.tok) ? m.tok : null;
    if (!tok) return this.bye(ws, 4000, 'Trình duyệt gửi thiếu mã nhận diện.');
    let i = R.seats.findIndex(s => !s.bot && s.tok === tok);
    if (i < 0) {
      if (R.phase !== 'wait') return this.bye(ws, 4003, 'Ván trong phòng này đã bắt đầu.');
      if (R.seats.length >= R.opts.seats) return this.bye(ws, 4003, 'Phòng đã đủ người.');
      let n = cleanName(m.name), k = 2; const base = n.slice(0, 13);
      while (R.seats.some(s => s.n === n)) n = base + ' ' + k++;
      i = R.seats.push({ n, tok, bot: false, on: true, off: 0, auto: false, miss: 0 }) - 1;
      if (!R.host) R.host = tok;
    } else {
      const old = this.sock(tok);
      if (old && old !== ws) { old.serializeAttachment(null); this.bye(old, 4001, 'Bạn đã mở phòng này ở tab khác.'); }
    }
    ws.serializeAttachment({ tok });
    const s = R.seats[i]; s.on = true; s.off = 0;
    if (R.phase === 'play') this.wake(i);
    if (R.phase === 'wait' && R.opts.auto) this.countdown();
    await this.changed();
  }
  wake(i) { const s = this.R.seats[i]; s.auto = false; s.miss = 0; if (!this.R.G.ps[i].out) this.R.G.ps[i].ai = null; }
  sleep(i) { const s = this.R.seats[i]; s.auto = true; this.R.G.ps[i].ai = 2; }

  async webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch {} return this.dropped(ws); }
  async webSocketError(ws) { return this.dropped(ws); }
  async dropped(ws) {
    if (!this.R) return;
    let tok; try { tok = ws.deserializeAttachment()?.tok; } catch {}
    // tài liệu Cloudflare: attachment có thể mất khi đóng, nên dò lại toàn bộ chỗ ngồi
    let hit = false;
    for (const s of this.R.seats) if (!s.bot && s.on && (!tok || s.tok === tok)) {
      if (!this.ctx.getWebSockets().some(w => w !== ws && w.readyState === 1 && w.deserializeAttachment()?.tok === s.tok)) { s.on = false; s.off = Date.now(); hit = true; }
    }
    if (hit) await this.changed();
  }
  async leave(ws, i) {
    const { R } = this, s = R.seats[i];
    ws.serializeAttachment(null); try { ws.close(1000, 'leave'); } catch {}
    s.on = false; s.off = Date.now();
    if (R.phase === 'play') this.sleep(i); else R.seats.splice(i, 1);
    await this.changed();
  }
  // có người vào, ra, rớt mạng: chuyển chủ phòng nếu cần, lưu, báo cả phòng, hẹn giờ lại
  async changed() {
    const { R } = this;
    if (!R.seats.some(s => s.tok === R.host && s.on)) { const h = this.humans()[0]; if (h) R.host = h.tok; }
    if (R.phase === 'wait') { if (R.opts.auto) this.countdown(); }
    this.plan(); await this.save(); this.cast(); await this.announce();
  }

  /* ---------- bắt đầu, chơi lại ---------- */
  countdown() {
    const { R } = this, n = R.seats.length, now = Date.now();
    if (!n) { R.startAt = 0; return; }
    const want = now + (n >= R.opts.seats ? 4 : n > 1 ? 20 : 45) * S;
    if (!R.startAt || want < R.startAt || (n === 1 && R.had > 1)) R.startAt = want;
    R.had = n;
  }
  async start(ws) {
    const { R } = this, o = R.opts, live = R.seats.filter(s => s.on);
    if (live.length < 1 || (live.length < 2 && !o.fill)) { if (ws) this.send(ws, { t: 'err', m: 'Cần ít nhất 2 người để bắt đầu.' }); return; }
    R.seats = live;
    if (o.fill) for (const n of BOTS) if (R.seats.length < o.seats) R.seats.push({ n: R.seats.some(s => s.n === n) ? n + ' (máy)' : n, tok: '', bot: true, on: true, auto: false });
    R.G = newGame(R.seats.length - 1, 2, o.limit, o.mode, R.seats.map(s => s.n));
    R.seats.forEach((s, i) => { R.G.ps[i].ai = s.bot ? 2 : null; s.miss = 0; s.auto = false; });
    Object.assign(R, { phase: 'play', seq: R.seq + 1, startAt: 0, busy: Date.now() + 1500, since: null, clock: o.turn * S, late: false, key: '', of: {}, tk: '' });
    this.plan(); await this.save(); this.cast(); await this.announce();
  }
  async again() {
    const { R } = this;
    R.seats = R.seats.filter(s => !s.bot && s.on); R.G = null; R.phase = 'wait'; R.startAt = 0; R.opts.auto = false;
    await this.changed();
  }

  /* ---------- nước đi ---------- */
  async request(ws, i, a) {
    const { R } = this, G = R.G, no = m => this.send(ws, { t: 'err', m });
    if (!a || !TYPES.test(a.t)) return no('Nước đi không hợp lệ.');
    setMode(G.mode);
    const int = (v, d = 0) => Number.isInteger(v) && Math.abs(v) < 1e6 ? v : d, list = l => Array.isArray(l) ? [...new Set(l.filter(x => Number.isInteger(x) && x >= 0 && x < N))] : [];
    const own = actor(G) === i, any = G.mode === 'std' && ANY.test(a.t);
    if (!own && !any) return no('Chưa đến lượt bạn.');
    const b = { t: a.t }; if (a.i !== undefined) b.i = int(a.i, -1); if (a.t === 'bid') b.n = int(a.n, 0);
    if (['build', 'sell', 'mort', 'free', 'place'].includes(a.t) && !(b.i >= 0 && b.i < N)) return no('Nước đi không hợp lệ.');
    if (any) b.w = i;
    if (a.t === 'offer') {
      Object.assign(b, { to: int(a.to, -1), give: list(a.give), get: list(a.get), cash: int(a.cash), gc: Math.max(0, int(a.gc)), tc: Math.max(0, int(a.tc)) });
      if (!G.ps[b.to]) return no('Nước đi không hợp lệ.');
      if ((R.of[i] || 0) >= 4) return no('Bạn đã đề nghị nhiều lần, chờ lượt sau nhé.');
    }
    const s = R.seats[i], was = s.auto; if (was) this.wake(i);
    if (a.t === 'auto') { // tự bán nhà, cầm cố cho đủ trả nợ
      let r; while (G.phase === 'debt' && G.turn === i && G.ps[i].cash < G.debt.amt && (r = raise(G)) && act(G, r));
      b.t = 'mort'; return this.done(b, i, G.ps[i].pos);
    }
    if (!await this.apply(b, i)) { no('Lúc này chưa làm được việc đó.'); if (was) await this.changed(); return; }
    if (a.t === 'offer') R.of[i] = (R.of[i] || 0) + 1;
    s.miss = 0;
  }
  async apply(a, w) {
    const G = this.R.G; setMode(G.mode);
    const pos = G.ps[G.turn].pos; G.tr = [];
    let ok = false; try { ok = act(G, a); } catch (e) { console.error('act', a, e); }
    if (!ok) return false;
    await this.done(a, w, pos);
    return true;
  }
  // sau mỗi nước đi thành công
  async done(a, w, pos) {
    const { R } = this, G = R.G, now = Date.now(), T = R.opts.turn * S;
    if (R.since) { R.clock -= Math.max(0, now - R.since); R.since = null; }
    let ms = 0; // thời gian trình duyệt cần để diễn hoạt hình
    if (a.t === 'roll') { ms = 1500; let p = pos; for (const m of G.tr) { ms += m.jump ? 850 : (m.back ? (p - m.to + N) % N : (m.to - p + N) % N) * 280 + 350; p = m.to; } R.clock = T; }
    R.busy = Math.max(now, R.busy || 0) + ms;
    if (a.t !== 'roll') R.busy = Math.max(R.busy, now);
    const tk = G.turn + '/' + G.round;
    if (tk !== R.tk) { R.tk = tk; R.clock = T; R.late = false; R.of = {}; }
    G.log.length = Math.min(G.log.length, 20);
    if (G.phase === 'over') R.phase = 'over';
    R.seq++;
    this.plan(); await this.save(); this.cast(a, w);
    if (R.phase === 'over') await this.announce();
  }

  /* ---------- hẹn giờ ---------- */
  // Quyết định việc kế tiếp xảy ra lúc nào (R.at)
  plan() {
    const { R } = this, now = Date.now(); clearTimeout(this.tm); this.tm = 0;
    if (!this.humans().length) { // không ai nối mạng: tạm dừng ván, hẹn xóa phòng
      if (R.since) { R.clock -= Math.max(0, now - R.since); R.since = null; }
      if (!R.idle) R.idle = now; R.who = -1; R.key = '';
      return this.alarmAt(R.at = R.idle + (R.phase === 'play' ? EMPTY : 2 * 60 * S));
    }
    R.idle = 0;
    if (R.phase !== 'play') {
      const l = R.seats.filter(s => !s.on).map(s => s.off + WAIT_DROP); if (R.startAt) l.push(R.startAt); l.push(now + HEART);
      return this.alarmAt(R.at = Math.min(...l));
    }
    const G = R.G; setMode(G.mode);
    const w = actor(G), s = R.seats[w], from = Math.max(now, R.busy || 0);
    if (s.bot || s.auto) {
      if (R.since) { R.clock -= Math.max(0, now - R.since); R.since = null; }
      R.who = -1; R.key = ''; R.at = from + (G.auc ? 700 : G.offer ? 1400 : 1000);
      this.tm = setTimeout(() => this.fire(), R.at - now);
      return this.alarmAt(R.at + 4 * S); // dự phòng nếu object bị khởi động lại
    }
    const sp = G.offer ? OFFER : G.place || G.auc ? BID : 0, key = [w, R.seq, sp].join();
    if (sp) {
      const k = [w, G.auc?.i, G.auc?.bid, G.offer?.from, sp].join();
      if (k !== R.key) { R.key = k; R.at = from + sp; }
      R.since = null;
    } else {
      R.key = key;
      if (!R.since) R.since = from; 
      if (G.phase === 'debt') R.clock = Math.max(R.clock, 0) < 20 * S && !R.late && !R.grace ? (R.grace = 1, 20 * S) : R.clock; else R.grace = 0;
      R.at = R.since + (R.late ? LATE : Math.max(R.clock, 3 * S));
    }
    R.who = w; R.end = R.at;
    if (!s.on) R.at = Math.min(R.at, Math.max(s.off + GONE, now + S));
    this.alarmAt(R.at);
  }
  // Đặt báo thức ít nhất có thể: báo thức sớm hơn cần thiết thì khi kêu sẽ tự hẹn lại
  alarmAt(t) { if (this.al > Date.now() && this.al <= t) return; this.al = t; this.ctx.storage.setAlarm(t); }
  async alarm() {
    this.al = 0; if (!this.R) return;
    if (this.R.at > Date.now() + 30) return this.alarmAt(this.R.at + (this.tm ? 4 * S : 0));
    return this.fire();
  }
  async fire() {
    const { R } = this, now = Date.now(); if (!R) return;
    if (R.at > now + 30) return this.plan();
    if (!this.humans().length) return this.destroy();
    if (R.phase !== 'play') {
      const n = R.seats.length; R.seats = R.seats.filter(s => s.on || now - s.off < WAIT_DROP - 100);
      if (R.phase === 'wait' && R.startAt && now >= R.startAt - 30) return this.start();
      if (n !== R.seats.length) return this.changed();
      this.plan(); await this.save(); return this.announce();
    }
    const G = R.G; setMode(G.mode);
    const w = actor(G), s = R.seats[w]; let a;
    if (s.bot || s.auto) a = ai(G);
    else {
      if (!s.on && now >= s.off + GONE - 30) { this.sleep(w); return this.changed(); }
      if (G.offer) a = { t: 'no' }; else if (G.auc) a = { t: 'fold' };
      else {
        if (!R.late) { R.late = true; if (++s.miss >= 2) { this.sleep(w); return this.changed(); } }
        a = G.phase === 'roll' ? { t: 'roll' } : G.phase === 'end' ? { t: 'end' } : ai(G); // hết giờ: đi nước an toàn, không tự xây hay trao đổi thay bạn
      }
    }
    if (await this.apply(a, w)) return;
    for (const t of ['end', 'fold', 'no', 'roll', 'skip']) if (await this.apply({ t }, w)) return;
    console.error('ket', G.phase, a); R.busy = now + 3 * S; this.plan();
  }

  /* ---------- gửi trạng thái ---------- */
  cast(a, w) {
    const { R } = this, now = Date.now();
    const G = R.G && { ...R.G, dk: null, no: {}, cool: {} };   // giấu thứ tự bộ thẻ
    const base = {
      t: 'st', seq: R.seq, a: a ? { t: a.t, w } : null, G, who: R.phase === 'play' ? R.who : -1, left: R.who >= 0 ? R.end - now : 0,
      room: { code: R.code, phase: R.phase, opts: R.opts, start: R.startAt ? R.startAt - now : 0, host: R.seats.findIndex(s => s.tok && s.tok === R.host), seats: R.seats.map(s => ({ n: s.n, bot: s.bot, on: s.on, auto: s.auto })) }
    };
    for (const ws of this.ctx.getWebSockets()) {
      const tok = ws.deserializeAttachment()?.tok, you = tok ? R.seats.findIndex(s => s.tok === tok) : -1;
      if (you >= 0) this.send(ws, { ...base, you });
    }
  }
}
