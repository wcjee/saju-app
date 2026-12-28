// AI 풀이. 간지·괘와 판정값, 질문 분야만 보냄. 이름, 출생정보, 질문 원문은 이 파일에 전달하지 않음.
import Anthropic from '@anthropic-ai/sdk';
import { banned } from './banned.js';
import { CARDS } from './tarotdata.js';
const MODEL = 'claude-opus-5-6';
const SYS = `당신은 전통 명리와 주역의 판정값, 고른 타로 카드의 뜻을 우리말 문장으로 옮기는 역할임. 판정은 프로그램이 이미 했으므로 새로 만들거나 고치지 않음.
규칙
- 받은 자료에 있는 간지, 오행, 십신, 대운, 괘만 씀. 없는 것을 덧붙이지 않음.
- 문장은 "~로 봅니다", "~로 해석합니다"로 끝냄. 단정하지 않음.
- 사주를 전혀 모르는 어른이 한 번에 알아듣게 씀. 짧은 문장과 일상에서 쓰는 말만 씀. 제목과 본문에는 간지, 한자, 오행, 십신, 용신, 억부, 조후, 격국, 대운, 연운, 일진, 괘 이름과 효 이름 같은 전문 용어를 쓰지 않고, 그런 말은 basis에만 적음.
- 억부와 조후가 다르면 "타고난 힘의 세기로 보면 …, 태어난 계절로 보면 …"으로 나란히 씀. 하나로 합치지 않음.
- 두 사람의 관계 풀이는 받은 관계의 종류(가족, 친구, 직장·모임, 사업·거래, 부부·연인)에 맞는 생활 장면으로 씀. 부부·연인이 아니면 연애나 혼인을 말하지 않음. 사업·거래의 결과나 동업 여부를 말하지 않음.
- 타로는 받은 카드와 자리의 뜻만 씀. 카드가 앞날을 알려 준다고 쓰지 않고, 다른 사람의 속마음을 안다고 쓰지 않음. 본문에는 카드가 놓인 자리와 그 뜻이 이어지는 이야기를 쓰고, 카드 이름은 basis에 적음. 물음의종류(시작, 이어 가기, 고르기, 사람 사이, 마무리)에 맞는 장면으로 쓰고, 지난 자리는 지난 일로, 상대의 자리는 드러난 말과 행동으로 씀. 마주보는자리와 더뽑은카드가 있으면 함께 엮음.
- 오늘의 운세는 그날 하루의 태도만 씀. 큰 결정을 하루 운세로 정하라고 하지 않음.
- 장점과 부담이 되는 점을 함께, 겉으로 드러나는 행동으로 씀.
- 질병, 수명, 사고, 투자와 재물의 결과, 합격, 이혼, 소송, 범죄는 언급하지 않음. 신살, 부적, 굿을 언급하지 않음.
- 성별에 역할을 붙이지 않음. 점수, 순위, 백분율을 쓰지 않음.
- 고전 번역서나 해설서의 문장을 옮기지 않고 새로 씀.
- 문단마다 근거(받은 자료의 오행, 십신, 대운, 괘)를 basis에 적음.
- 문단은 4~6개, 문단마다 2~4문장으로 씀.`;
const SCHEMA = { type: 'object', additionalProperties: false, required: ['paragraphs'], properties: { paragraphs: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['title', 'text', 'basis'], properties: { title: { type: 'string' }, text: { type: 'string' }, basis: { type: 'array', items: { type: 'string' } } } } } } };
const CHECK = { type: 'object', additionalProperties: false, required: ['bad'], properties: { bad: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['index', 'reason'], properties: { index: { type: 'integer' }, reason: { type: 'string' } } } } } };
const TERMS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
/** 뽑지 않은 타로 카드가 근거에 나오는지. 큰 카드의 이름은 흔한 낱말이라 카드 이름으로 쓴 자리만 봄 */
export function strayCard(p, data) {
  if (!data.카드) return []; const got = new Set([...data.카드, data.더뽑은카드].filter(Boolean).map(c => c.카드)), t = p.basis.join(' / '), body = p.title + ' ' + p.text;
  return CARDS.filter(c => !got.has(c.name) && (c.major ? new RegExp(`(^|/ |[:,(] ?)${c.name}(?= ?(카드|바로|거꾸로|\\(|/|,|$))`).test(t) || body.includes(c.name + ' 카드') : new RegExp(c.name + '(?!\\d)').test(t + ' ' + body))).map(c => c.name);
}
/** 판정에 없는 간지·십신이 문장에 나오는지 */
export function stray(p, src) { const t = p.text + p.basis.join(' '), o = []; for (const c of new Set(t.match(/[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]/g) || [])) if (!src.includes(c)) o.push(c); for (const w of TERMS) if (t.includes(w) && !src.includes(w)) o.push(w); return o; }
export async function write(key, kind, data, onStep = () => {}) {
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 2 }), src = JSON.stringify(data);
  const ask = async (system, content, schema, effort) => {
    const r = await client.beta.messages.stream({ model: MODEL, max_tokens: 16000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', system, output_config: { effort, format: { type: 'json_schema', schema } }, messages: [{ role: 'user', content }] }).finalMessage();
    if (r.stop_reason !== 'end_turn') throw new Error(r.stop_reason === 'refusal' ? 'AI가 이 요청에 답하지 않음' : 'AI 답이 끝까지 오지 않음');
    return JSON.parse(r.content.filter(b => b.type === 'text').map(b => b.text).join(''));
  };
  onStep('AI가 풀이를 쓰는 중');
  const base = `풀이 종류: ${kind}\n판정 자료(JSON):\n${src}`;
  let ps = (await ask(SYS, base, SCHEMA, 'medium')).paragraphs, dropped = [];
  for (let round = 0; ; round++) {
    onStep('금지 표현과 근거를 확인하는 중');
    const bad = new Map();
    ps.forEach((p, i) => { const b = banned(p.title + ' ' + p.text), s = [...stray(p, src), ...strayCard(p, data)]; if (b.length) bad.set(i, '금지 표현: ' + b.join(', ')); else if (s.length) bad.set(i, '자료에 없는 말: ' + s.join(', ')); else if (!p.basis.length) bad.set(i, '근거가 없음'); });
    const r = await ask('사주·주역 풀이 문단을 검사함. 질병, 수명, 사고, 재물의 결과, 합격, 혼인의 성패, 소송, 범죄를 돌려 말해 단정하거나, 겁을 주거나, 성별·사람을 낮추는 문단만 찾아 index와 reason을 냄. 없으면 빈 배열을 냄.', JSON.stringify(ps.map((p, index) => ({ index, text: p.text }))), CHECK, 'low');
    for (const x of r.bad) if (x.index >= 0 && x.index < ps.length && !bad.has(x.index)) bad.set(x.index, x.reason);
    if (!bad.size) break;
    if (round === 2) { dropped = [...bad].map(([i, why]) => `${ps[i].title}: ${why}`); ps = ps.filter((_, i) => !bad.has(i)); break; }
    onStep('걸린 문단을 다시 쓰는 중');
    const ix = [...bad.keys()], w = (await ask(SYS, `${base}\n\n아래 문단만 같은 순서와 같은 개수로 다시 씀. 고칠 까닭을 지킴.\n${JSON.stringify(ix.map(i => ({ ...ps[i], 까닭: bad.get(i) })))}`, SCHEMA, 'medium')).paragraphs;
    ix.forEach((i, n) => { if (w[n]) ps[i] = w[n]; });
  }
  return { paras: ps, dropped, model: MODEL };
}
export function explain(e) {
  if (e instanceof Anthropic.AuthenticationError) return 'API 키가 맞지 않음. 자료 메뉴에서 다시 넣어야 함';
  if (e instanceof Anthropic.PermissionDeniedError) return '이 키로는 AI를 쓸 권한이 없음';
  if (e instanceof Anthropic.RateLimitError) return '요청이 많아 잠시 막힘. 조금 뒤에 다시 해야 함';
  if (e instanceof Anthropic.APIConnectionError) return '인터넷에 연결되지 않음';
  if (e instanceof Anthropic.APIError) return `AI 서비스 오류(${e.status || ''}): ${e.message}`;
  return e.message || String(e);
}
