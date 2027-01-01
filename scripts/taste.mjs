// AI마다 추천하는 방식이 어떻게 다른지 원본 답변에서 세어 data/taste.json 을 만듭니다.
// 사용: node scripts/taste.mjs <원본 폴더>
import fs from "node:fs";
import path from "node:path";
const root = process.argv[2] || "genrank-data", J = (f) => JSON.parse(fs.readFileSync(f, "utf8")), KINDS = ["cream", "serum", "toner", "lip", "base", "eye"], ins = J("data/insights.json");
const NAME = [["naver-ai-overview", "네이버 AI 브리핑"], ["google-ai-overview", "구글 AI 개요"], ["naver-ai-mode", "네이버 AI탭"], ["claude", "Claude"], ["gemini", "Gemini"], ["gpt", "ChatGPT"]];
const PRICE = /가격|가성비|\d[\d,]*\s?원/, REVIEW = /후기|리뷰|랭킹|평점/, SAME = { Aestura: "에스트라", Romand: "롬앤", 바이오힐보: "바이오힐" };
const A = [], who = {};
for (const k of KINDS) for (const f of fs.readdirSync(path.join(root, k)).filter((n) => /_\d{4}-\d\d-\d\d\.json$/.test(n))) for (const r of J(path.join(root, k, f)).responses) {
  if (r.status !== "ok" || !r.response_text) continue;
  // 출처 링크 안의 글은 AI가 한 말이 아니라서 지우고 셉니다.
  const a = { k, ai: NAME.find(([x]) => r.model_id.includes(x))[1], t: r.response_text.replace(/\]\([^)]*\)/g, "]").replace(/https?:\S+/g, ""), e: r.entities || [] }; A.push(a); for (const e of a.e) (who[e.id] ??= new Set()).add(a.ai);
}
const med = (l) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }, data = Object.fromEntries(KINDS.map((k) => [k, J(`data/${k}.json`)]));
const out = ins.ais.map((ai) => {
  const X = A.filter((a) => a.ai === ai), ids = [...new Set(X.flatMap((a) => a.e.map((e) => e.id)))], br = {}, prices = [];
  for (const a of X) for (const b of new Set(a.e.map((e) => e.name.split(/[\s(]/)[0]))) br[SAME[b] || b] = (br[SAME[b] || b] || 0) + 1;
  for (const k of KINDS) for (const t of data[k].top) if (t.price) for (let i = 0; i < (ins.kinds[k].products[t.id].ais[ai] || 0); i++) prices.push(t.price);
  return { ai, answers: X.length, price: X.filter((a) => PRICE.test(a.t)).length, review: X.filter((a) => REVIEW.test(a.t)).length, named: X.reduce((n, a) => n + a.e.length, 0), products: ids.length, only: ids.filter((i) => who[i].size === 1).length, brands: Object.entries(br).sort((a, b) => b[1] - a[1]).slice(0, 3), mid: med(prices), priced: prices.length };
});
fs.writeFileSync("data/taste.json", JSON.stringify(out, null, 1) + "\n"); console.log(JSON.stringify(out));
