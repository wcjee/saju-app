import esbuild from 'esbuild'; import fs from 'node:fs'; import crypto from 'node:crypto';
const V = process.env.V || '개발판', out = 'docs';
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);
await esbuild.build({ entryPoints: { app: 'src/ui.js' }, bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022', outdir: out, chunkNames: 'c-[hash]', define: { VERSION: JSON.stringify(V), CLIENT_ID: JSON.stringify(process.env.CLIENT ?? fs.readFileSync('client-id.txt', 'utf8').trim()) }, logLevel: 'warning', legalComments: 'none' });
for (const f of ['index.html', 'style.css']) fs.copyFileSync('src/' + f, out + '/' + f);
fs.cpSync('public', out, { recursive: true });
// 관상의 얼굴 찾기 부품: 커서 설치 목록(files)에 넣지 않고 처음 쓸 때 받음
const MP = 'node_modules/@mediapipe/tasks-vision/'; fs.mkdirSync(out + '/face'); for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) fs.copyFileSync(MP + 'wasm/' + f, out + '/face/' + f); fs.copyFileSync('LICENSE-mediapipe.txt', out + '/face/LICENSE.txt'); fs.copyFileSync('LICENSE-hanja.txt', out + '/face/LICENSE-hanja.txt');
fs.writeFileSync(out + '/.nojekyll', ''); fs.writeFileSync(out + '/robots.txt', 'User-agent: *\nDisallow: /\n');
fs.writeFileSync(out + '/manifest.webmanifest', JSON.stringify({ name: '사주풀이', short_name: '사주풀이', lang: 'ko', start_url: './', scope: './', id: './', display: 'standalone', orientation: 'any', background_color: '#ffffff', theme_color: '#ffffff', icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }));
const files = fs.readdirSync(out).filter(f => !['.nojekyll', 'robots.txt', 'face', 'tarot', 'pdf'].includes(f)).sort(), h = crypto.createHash('sha256'); for (const f of files) h.update(f).update(fs.readFileSync(out + '/' + f));
const ver = 'saju-' + h.digest('hex').slice(0, 12);
// 바로 앞 판의 파일은 남겨 둠. 새 판이 올라와도 이미 열려 있는 앱이 자기 부품을 찾을 수 있게 함
fs.writeFileSync(out + '/sw.js', `const C='${ver}',F=${JSON.stringify(['./', ...files])};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('saju-')&&x!==C).slice(0,-1).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;if(new URL(e.request.url).pathname.match(/\\/(face|tarot|pdf)\\//))return e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request)));e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||caches.match(e.request)).then(r=>r||fetch(e.request)))});
`);
console.log(ver, files.map(f => f + ' ' + (fs.statSync(out + '/' + f).size / 1024 | 0) + 'K').join(', '));
