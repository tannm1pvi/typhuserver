// Chép phần luật chơi từ ../index.html sang src/engine.js, để web và server luôn cùng một bộ luật.
// Chỉ cần chạy lại (npm run sync) khi bạn sửa luật trong index.html.
import { readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const m = html.match(/<script id="engine">([\s\S]*?)<\/script>/);
if (!m) throw new Error('Không thấy <script id="engine"> trong index.html');
writeFileSync(new URL('./src/engine.js', import.meta.url),
  '// TỰ SINH TỪ index.html, đừng sửa ở đây. Chạy "npm run sync" để cập nhật.\n' + m[1] +
  '\nexport { newGame, act, ai, actor, raise, setMode, ANY, MODES, N };\nexport const useRandom = f => { RNG = f };\n');
console.log('Đã cập nhật src/engine.js');
