// GenRank 원본(genrank-data.mjs로 받은 폴더)에서 개수만 세어 data/insights.json 을 만듭니다.
// 사용: node scripts/insights.mjs <원본 폴더>   (폴더 안에 cream/ serum/ toner/ lip/ base/ eye/)
import fs from "node:fs";
import path from "node:path";
const root = process.argv[2] || "genrank-data", KINDS = ["cream", "serum", "toner", "lip", "base", "eye"];
const AI = { "GPT-6 Luna": "ChatGPT", "Gemini 3.5 Flash-Lite": "Gemini", "Claude Haiku 5.5": "Claude", "Naver AI Briefing": "네이버 AI 브리핑", "Google AI Overviews": "구글 AI 개요", "Naver AI Tab": "네이버 AI탭", "Google AI Mode": "구글 AI 모드" };
const J = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
// 답변에 이 낱말이 나온 수를 셉니다. 뜻이 좋은지 나쁜지는 가리지 않습니다.
const ING = { 히알루론산: /히알루론/, 세라마이드: /세라마이드/, 판테놀: /판테놀/, 병풀: /병풀|시카|마데카|센텔라/, 나이아신아마이드: /나이아신/, 비타민C: /비타민 ?C|비타C/i, 레티놀: /레티놀|레티날/, 어성초: /어성초/, 펩타이드: /펩타이드/, 스쿠알란: /스쿠알란/, "산 성분(AHA·BHA·PHA)": /AHA|BHA|PHA|LHA|바하|살리실/i, 글루타치온: /글루타치온/ };
const WHY = { 지속력: /지속력|오래 ?가|롱래스팅/, 커버력: /커버력|커버가/, 가성비: /가성비|저렴|부담 없는 가격/, "촉촉함·보습": /촉촉|보습|수분/, "진정·순함": /진정|저자극|순한|민감/, "번짐 적음": /번짐|워터프루프/, "발색·색상": /발색|컬러|색상/, "밀착력": /밀착/, "산뜻함": /산뜻|끈적/, "후기·순위": /후기|리뷰|랭킹|1위|어워즈/ };
const byText = {};
const out = { daiso: { byAi: {}, each: 0, questions: [] }, answers: 0, weeks: [], ais: [], questions: [], kinds: {} };
for (const k of KINDS) {
  const dir = path.join(root, k), names = fs.readdirSync(dir), rf = names.find((f) => /^ranking/.test(f)), rj = J(path.join(dir, rf));
  const ranks = rj.rankings ?? rj.items, data = J(`data/${k}.json`), byId = {};
  // 우리 목록의 제품 하나에 GenRank 이름이 둘일 수 있습니다(순위에서 합친 제품).
  for (const t of data.top) { const list = ranks.filter((r) => r.rank === t.rank || (t.rankLabel && String(t.rankLabel).split(/\D+/).includes(String(r.rank)))); for (const r of list) byId[r.id] = t.id; }
  const K = (out.kinds[k] = { questions: 0, answers: 0, products: {}, ingredients: {}, reasons: {} }), qs = new Set();
  for (const t of data.top) { const r = ranks.find((x) => x.rank === t.rank); K.products[t.id] = { slug: r.slug, prev: r.previous_rank ?? null, total: 0, ais: {}, weeks: {} }; }
  for (const f of names.filter((n) => /_\d{4}-\d\d-\d\d\.json$/.test(n))) {
    const j = J(path.join(dir, f)), nm = Object.fromEntries(j.models.map((m) => [m.model_id, AI[m.name] || m.name])); qs.add(j.question.slug);
    if (!out.weeks.includes(j.week_start)) out.weeks.push(j.week_start);
    for (const r of j.responses) {
      if (r.status !== "ok" || !r.response_text) continue;
      const ai = nm[r.model_id]; if (!out.ais.includes(ai)) out.ais.push(ai);
      out.answers++; K.answers++;
      // 답변 글이나 GenRank가 뽑은 제품 이름에 "다이소"가 있는 답변만 셉니다. 추천인지 언급인지는 가리지 않습니다.
      const say = r.response_text.includes("다이소") || (r.entities || []).some((e) => e.name.includes("다이소")), q = (byText[j.question.slug] ??= { slug: j.question.slug, kind: k, text: j.question.text, n: 0, of: 0, ais: {}, other: {}, week: "" });
      out.daiso.byAi[ai] = (out.daiso.byAi[ai] || 0) + say; q.of++; q.n += say; q.ais[ai] = (q.ais[ai] || 0) + say;
      // 가장 최근 주에 AI가 말한 제품 이름 2개. 다이소를 말하지 않은 AI가 대신 무엇을 말했는지 보여줄 때 씁니다.
      if (j.week_start >= q.week) { q.week = j.week_start; q.other[ai] = (r.entities || []).slice(0, 2).map((e) => e.name.split(",")[0]); }
      for (const [n, re] of Object.entries(ING)) if (re.test(r.response_text)) K.ingredients[n] = (K.ingredients[n] || 0) + 1;
      for (const [n, re] of Object.entries(WHY)) if (re.test(r.response_text)) K.reasons[n] = (K.reasons[n] || 0) + 1;
      for (const id of new Set((r.entities || []).map((e) => byId[e.id]).filter(Boolean))) { const p = K.products[id]; p.total++; p.ais[ai] = (p.ais[ai] || 0) + 1; p.weeks[j.week_start] = (p.weeks[j.week_start] || 0) + 1; }
    }
  }
  K.questions = qs.size;
  // 추천 일치도: 가장 최근 주에, 같은 질문을 받은 AI 가운데 몇 곳이 같은 제품을 말했는지 셉니다.
  const last = names.map((n) => (n.match(/_(\d{4}-\d\d-\d\d)\.json$/) || [])[1]).filter(Boolean).sort().at(-1);
  for (const f of names.filter((n) => n.endsWith(`_${last}.json`)).sort()) {
    const j = J(path.join(dir, f)), nm = Object.fromEntries(j.models.map((m) => [m.model_id, AI[m.name] || m.name])), by = {}, asked = [];
    for (const r of j.responses) {
      if (r.status !== "ok" || !r.response_text) continue;
      asked.push(nm[r.model_id]);
      for (const e of r.entities || []) { const id = byId[e.id], key = id || e.id, x = (by[key] ??= { id: id || null, name: id ? data.top.find((t) => t.id === id).name : e.name, ais: [] }); if (!x.ais.includes(nm[r.model_id])) x.ais.push(nm[r.model_id]); }
    }
    const list = Object.values(by).sort((a, b) => b.ais.length - a.ais.length || Number(!!b.id) - Number(!!a.id));
    out.questions.push({ kind: k, slug: j.question.slug, text: j.question.text, asked, products: list.length, top: list.slice(0, 3), ours: Object.fromEntries(list.filter((x) => x.id).map((x) => [x.id, x.ais])) });
  }
}
out.daiso.questions = Object.values(byText).filter((q) => q.n).sort((a, b) => b.n - a.n);
out.daiso.each = out.answers / out.ais.length;
out.weeks.sort();
out.ais.sort((a, b) => Object.values(AI).indexOf(a) - Object.values(AI).indexOf(b));
fs.writeFileSync("data/insights.json", JSON.stringify(out, null, 1));
console.log(out.answers, out.weeks, out.ais);
