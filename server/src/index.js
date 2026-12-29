// Server cho game Tỷ phú Xuyên Việt: chạy trên Cloudflare Workers + Durable Objects.
//   GET  /rooms       danh sách phòng công khai đang chờ
//   POST /rooms       tạo phòng, trả về { code }
//   POST /quick       ghép nhanh, trả về { code }
//   GET  /ws/<code>   nối WebSocket vào phòng
import { Room, CODE, newCode, cleanOpts } from './room.js';
import { Lobby } from './lobby.js';
export { Room, Lobby };

const okOrigin = (env, o) => {
  const l = (env.ALLOWED_ORIGINS || '*').split(',').map(s => s.trim().replace(/\/$/, ''));
  return l.includes('*') || l.includes(o);
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': origin || '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin', 'Cache-Control': 'no-store' };
    const json = (d, status = 200) => Response.json(d, { status, headers: cors });
    if (url.pathname === '/') return new Response('Server Ty phu Xuyen Viet dang chay.', { headers: cors });
    if (!okOrigin(env, origin)) return new Response('Trang web nay khong duoc phep dung server.', { status: 403 });
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const lobby = env.LOBBY.get(env.LOBBY.idFromName('main'));
    try {
      if (url.pathname === '/rooms' && req.method === 'GET') return json({ rooms: await lobby.list() });
      if (url.pathname === '/rooms' && req.method === 'POST') {
        const text = await req.text();
        if (text.length > 1000) return json({ error: 'Yêu cầu quá dài.' }, 413);
        const opts = cleanOpts(JSON.parse(text || '{}'));
        if (!await lobby.allow()) return json({ error: 'Đang có quá nhiều phòng mới, thử lại sau ít phút.' }, 429);
        for (let k = 0; k < 5; k++) {
          const code = newCode();
          if (await env.ROOM.get(env.ROOM.idFromName(code)).create(code, opts)) return json({ code });
        }
        return json({ error: 'Chưa tạo được phòng, thử lại nhé.' }, 503);
      }
      if (url.pathname === '/quick' && req.method === 'POST') {
        const code = await lobby.quick();
        return code ? json({ code }) : json({ error: 'Đang có quá nhiều phòng mới, thử lại sau ít phút.' }, 429);
      }
      const m = url.pathname.match(/^\/ws\/([A-Z0-9]+)$/);
      if (m && CODE.test(m[1])) {
        if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'Cần WebSocket.' }, 426);
        return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);
      }
    } catch (e) {
      console.error(e);
      return json({ error: 'Server gặp lỗi, thử lại nhé.' }, e instanceof SyntaxError ? 400 : 500);
    }
    return json({ error: 'Không có trang này.' }, 404);
  }
};
