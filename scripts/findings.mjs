// GenRank 답변 원문에서 두 가지를 세어 data/findings.json 을 만듭니다.
// 1) AI가 제품을 말할 때 성분을 말하는지, 가격을 말하는지  2) 성분이 확인된 다이소 제품이 답변에 나온 적이 있는지
// 사용: node scripts/findings.mjs <원본 폴더>
import fs from "node:fs";
import path from "node:path";
import { compare } from "../src/compare.mjs";
const root = process.argv[2] || "genrank-data", J = (f) => JSON.parse(fs.readFileSync(f, "utf8")), SKIN = ["cream", "serum", "toner"];
const ING = /히알루론|세라마이드|판테놀|병풀|시카|마데카|센텔라|티트리|나이아신|비타민 ?C|비타C|레티놀|레티날|바쿠치올|어성초|펩타이드|스쿠알란|AHA|BHA|PHA|LHA|바하|살리실|글루타치온|콜라겐|콜레스테롤|알부틴|트라넥삼|PDRN|시어버터|베타인/i;
const PRICE = /가격|원대|\d,?\d{3}원|\d천 ?원|만 ?원|저렴|가성비|부담 ?(이 )?(없|적)|저가/;
const norm = (s) => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, "");
const answers = [];
for (const k of ["cream", "serum", "toner", "lip", "base", "eye"]) for (const f of fs.readdirSync(path.join(root, k)).filter((n) => /_\d{4}-\d\d-\d\d\.json$/.test(n))) { const j = J(path.join(root, k, f)); for (const r of j.responses) if (r.status === "ok" && r.response_text) answers.push({ k, q: j.question.slug, w: j.week_start, ai: r.model_id, text: r.response_text, names: (r.entities || []).map((e) => e.name) }); }

// 다이소에서 파는 제품의 이름이 "다이소"라는 말 없이 나온 답변을 찾습니다. 이름이 "다이소"로 시작하는 자체 상품은 빼고, 이름 전체가 이어서 나와야 같은 제품으로 봅니다(브랜드만 같으면 세지 않음).
const PRODUCTS = [...new Set(["cream", "serum", "toner", "lip", "base", "eye"].flatMap((k) => { const d = J(`data/${k}.json`); return [...(d.daiso || []).map((x) => x.name), ...(d.direct || []).map((x) => x.name), ...d.top.flatMap((t) => [t.ask, t.same, t.feat].filter(Boolean).map((x) => x.name))]; }))].filter((n) => !n.startsWith("다이소")).map((n) => ({ n, w: norm(n.replace(/줌 바이|500ml|100매/g, "")) }));
const product = (line) => { const s = norm(line); return PRODUCTS.find((x) => s.includes(x.w))?.n; };
const NAME = { claude: "Claude", gemini: "Gemini", gpt: "ChatGPT", "google-ai-overview": "구글 AI 개요", "naver-ai-mode": "네이버 AI탭", "naver-ai-overview": "네이버 AI 브리핑" };
const aiOf = (id) => NAME[Object.keys(NAME).sort((a, b) => b.length - a.length).find((x) => id.includes(x))];
const silent = answers.filter((a) => !/다이소|daiso/i.test(a.text + a.names.join())).map((a) => ({ ai: aiOf(a.ai), slug: a.q, week: a.w, items: [...new Set([...a.text.split("\n"), ...a.names].map(product).filter(Boolean))] })).filter((a) => a.items.length);

const rows = [];
for (const a of answers.filter((x) => SKIN.includes(x.k))) {
  const L = a.text.split("\n"), at = {};
  for (const name of a.names) {
    const w = name.replace(/다이소/g, "").split(/\s+/).map(norm).filter((x) => x.length > 1); if (w.length < 2) continue;
    const i = L.findIndex((l) => { const n = norm(l); return w.filter((x) => n.includes(x)).length / w.length >= 0.7; }); if (i >= 0) (at[i] ??= []).push(name);
  }
  for (const [key, names] of Object.entries(at)) {
    if (names.length > 1) continue; // 한 줄에 제품이 여러 개면 누구 이야기인지 알 수 없어 뺍니다.
    const i = +key, head = /^\s*(#+|\*\*\d|\d+\.\s*\*\*|\*\*)/.test(L[i]) && L[i].replace(/[*#]/g, "").length < 80, b = [L[i]];
    for (let n = i + 1; n < L.length && n < i + 8; n++) { if (head ? /^\s*(#+|\*\*\d|\d+\.\s*\*\*)/.test(L[n]) : !/^\s{2,}\S/.test(L[n])) break; b.push(L[n]); }
    const block = b.join(" "); let t = block; for (const x of names[0].split(/\s+/)) if (x.length > 1) t = t.split(x).join(" "); // 이름에 든 성분은 세지 않습니다.
    rows.push({ q: a.q + a.ai, daiso: /다이소/.test(block + names[0]) || !!product(names[0]), ing: ING.test(t), price: PRICE.test(t) });
  }
}
const sum = (x) => ({ n: x.length, claude: x.filter((y) => /claude/.test(y.q)).length, ing: x.filter((y) => y.ing).length, price: x.filter((y) => y.price).length }), D = rows.filter((x) => x.daiso), O = rows.filter((x) => !x.daiso), same = new Set(D.map((x) => x.q));

// 다이소 제품 이름을 알아보는 규칙. 브랜드만 같은 다른 제품은 세지 않습니다.
const FIND = { "VT 피디알엔 광채 크림": /(피디알엔|PDRN)[^\n]{0,6}광채/i, "후시덤 베리어 리페어 수분크림": /후시덤[^\n]{0,14}수분 ?크림/, "후시덤 베리어 리페어 SOS 크림": /후시덤[^\n]{0,14}SOS/i, "본셉 레티놀 500 IU 세럼": /본셉[^\n]{0,6}(세럼|[^\d]500)/, "성분에디터 머루포도 비타씨 세럼": /머루포도/, "드롭비 잡티 말끔 앰플": /드롭비[^\n]{0,4}잡티/, "VT 리들샷 글루타치온 에센스": /리들샷[^\n]{0,14}글루타치온/, "제이엠솔루션 B5 히아 토너 500ml": /B5[^\n]{0,4}히아/i, "제이엠솔루션 B5 히아 토너 패드": /B5[^\n]{0,4}히아/i, "어퓨 더퓨어 칼라민 트러블 패드": /칼라민[^\n]{0,8}패드/ };
const said = {};
for (const k of SKIN) { const d = J(`data/${k}.json`); for (const t of d.top) { const c = compare(t, d); if (c.grp !== "ingredient" || c.d.name in said) continue; if (!FIND[c.d.name]) throw new Error(`이름 규칙이 없습니다: ${c.d.name}`); said[c.d.name] = answers.filter((a) => FIND[c.d.name].test(a.text + "\n" + a.names.join("\n"))).length; } }
const out = { answers: answers.length, talk: { daiso: sum(D), other: sum(O), sameQuestion: sum(O.filter((x) => same.has(x.q))) }, said, silent };
fs.writeFileSync("data/findings.json", JSON.stringify(out, null, 1) + "\n"); console.log(JSON.stringify(out, null, 1));
