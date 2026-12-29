// Sảnh chờ: một object duy nhất giữ danh sách phòng công khai và lo ghép nhanh.
import { DurableObject } from 'cloudflare:workers';
import { newCode, cleanOpts } from './room.js';

const STALE = 15 * 60e3;   // phòng im lặng quá 15 phút thì coi như đã mất
const PER_HOUR = 300;      // số phòng tối đa được tạo mỗi giờ, để không ai phá hết hạn mức miễn phí

export class Lobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.rooms = {}; this.made = []; this.queue = Promise.resolve();
    ctx.blockConcurrencyWhile(async () => { this.rooms = await ctx.storage.get('rooms') || {}; });
  }
  live() {
    const now = Date.now();
    for (const [c, r] of Object.entries(this.rooms)) {
      if (now - r.ts > STALE) delete this.rooms[c]; else r.hold = (r.hold || []).filter(t => t > now);
    }
    return Object.values(this.rooms);
  }
  save() { return this.ctx.storage.put('rooms', this.rooms); }
  allow() {
    const now = Date.now();
    this.made = this.made.filter(t => now - t < 3600e3);
    return this.made.length < PER_HOUR && !!this.made.push(now);
  }
  list() {
    return this.live().filter(r => r.n > 0 && r.n < r.seats).sort((a, b) => b.ts - a.ts).slice(0, 30)
      .map(({ code, host, n, seats, mode, turn, limit }) => ({ code, host, n, seats, mode, turn, limit }));
  }
  async set(r) { this.rooms[r.code] = { ...r, ts: Date.now(), hold: (this.rooms[r.code]?.hold || []).slice(1) }; await this.save(); }
  async del(code) { if (this.rooms[code]) { delete this.rooms[code]; await this.save(); } }
  // Xếp hàng từng yêu cầu một, để hai người bấm cùng lúc vào chung một phòng
  quick() {
    const job = this.queue.then(() => this.match());
    this.queue = job.catch(() => {});
    return job;
  }
  async match() {
    const free = r => r.seats - r.n - r.hold.length;
    const r = this.live().filter(r => free(r) > 0).sort((a, b) => (b.auto - a.auto) || (b.n - a.n))[0];
    if (r) { r.hold.push(Date.now() + 8e3); return r.code; }
    if (!this.allow()) return null;
    const code = newCode(), opts = cleanOpts({ seats: 4, fill: true, turn: 60, limit: 25, mode: 'std', open: true });
    opts.auto = true;
    if (!await this.env.ROOM.get(this.env.ROOM.idFromName(code)).create(code, opts)) return null;
    this.rooms[code] = { code, host: '', n: 0, seats: 4, mode: 'std', turn: 60, limit: 25, auto: true, ts: Date.now(), hold: [Date.now() + 8e3] };
    await this.save();
    return code;
  }
}
