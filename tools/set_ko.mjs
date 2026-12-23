// yi_ko.txt의 우리말 뜻을 yi.json에 넣고 금지 표현을 검사함
import fs from 'node:fs'; import { banned } from '../src/banned.js';
const Y = JSON.parse(fs.readFileSync('data/yi.json')), K = fs.readFileSync('data/yi_ko.txt', 'utf8').trim().split('\n').map(l => l.split('|')); let n = 0;
if (K.length !== 64) throw new Error('괘 수 ' + K.length);
Y.forEach((h, i) => { const k = K[i]; if (+k[0] !== i + 1 || k[1] !== h[2] || k.length - 2 !== h[3].length) throw new Error(`${i + 1} ${k[1]} ${h[2]} ${k.length} ${h[3].length}`); h[4] = k.slice(2); for (const t of h[4]) { n++; const b = banned(t); if (b.length) console.log('금지', k[0], t, b); if (/[.\s]$/.test(t)) console.log('끝 점', k[0], t); } });
fs.writeFileSync('data/yi.json', JSON.stringify(Y)); console.log(n, '구절');
