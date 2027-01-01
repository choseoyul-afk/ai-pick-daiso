// 발견: AI가 말한 성분을 성분표와 맞춰 본 결과를 셉니다. 판정은 compare.mjs 의 judge 를 그대로 씁니다.
import { compare, judge } from "./compare.mjs";
// 성분표에서 찾지 못한 성분은 어느 AI가 어느 질문에서 말했는지 함께 적습니다.
export const WHO = {
  "illiyoon 판테놀": ["Claude", "beauty-moisturizer-best-general", "2026-12-13"], "illiyoon 콜라겐": ["Claude", "beauty-moisturizer-best-general", "2026-12-13"],
  "sulwhasoo 인삼": ["구글 AI 개요", "beauty-moisturizer-best-general-5", "2026-12-27"], "mochi-toner 히알루론산": ["Gemini", "beauty-toner-best-general-3", "2026-12-20"],
};
// 일치: 성분표에 있음. 불일치: 성분표에 없음. 확인 불가: AI가 "23%"처럼 함량까지 말했지만 성분표에 함량이 없음.
export function verify(kinds) {
  const rows = kinds.filter((k) => k.mode !== "company").flatMap((k) => k.top.map((t) => { const j = judge(t, k.daiso, k.match); return { t, k, ok: j.real, no: j.missing, dose: t.dose || null }; }));
  const sum = (f) => rows.reduce((n, r) => n + f(r), 0);
  return { rows, ok: sum((r) => r.ok.length), no: sum((r) => r.no.length), unknown: sum((r) => (r.dose ? 1 : 0)), all: sum((r) => r.ok.length + r.no.length) };
}
// AI마다 다이소가 나온 답변 수. word: "다이소"라고 말한 답변, silent: 그 말 없이 다이소에서 파는 제품 이름만 말한 답변. 서로 겹치지 않습니다.
export const daisoBy = (ins, F, slug) => ins.ais.map((ai) => { const word = slug ? ins.daiso.questions.find((q) => q.slug === slug)?.ais[ai] || 0 : ins.daiso.byAi[ai], silent = F.silent.filter((x) => x.ai === ai && (!slug || x.slug === slug)).length; return { ai, word, silent, n: word + silent }; }).sort((a, b) => b.n - a.n);
// 제품 이름까지 나온 다이소 추천만 모아, 질문마다 어느 AI가 말했는지 봅니다. 브랜드만 말했거나 파는 곳으로만 말한 답변은 뺍니다.
export function reach(ins, F, DA) {
  const hit = [...DA.answers.filter((x) => x.scope === "제품"), ...F.silent], slugs = [...new Set(hit.map((x) => x.slug))], by = Object.fromEntries(slugs.map((s) => [s, new Set(hit.filter((x) => x.slug === s).map((x) => x.ai))]));
  return { slugs, by, of: slugs.length, only: slugs.filter((s) => by[s].size === 1), ais: ins.ais.map((ai) => ({ ai, n: slugs.filter((s) => by[s].has(ai)).length })).sort((a, b) => b.n - a.n) };
}
// 성분은 확인됐는데 AI 답변에 한 번도 나오지 않은 다이소 제품. 짝이 여러 개면 성분이 가장 많이 맞는 것을 대표로 씁니다.
export function missed(kinds, found) {
  const by = {};
  for (const k of kinds.filter((x) => x.mode !== "company")) for (const t of k.top) { const c = compare(t, k); if (c.grp === "ingredient" && found.said[c.d.name] === 0) (by[c.d.name] ??= []).push(c); }
  const full = (c) => c.j.best.same.length / c.j.real.length;
  return Object.values(by).map((list) => list.sort((a, b) => full(b) - full(a) || b.j.real.length - a.j.real.length || a.t.rank - b.t.rank)).sort((a, b) => full(b[0]) - full(a[0]) || b[0].j.real.length - a[0].j.real.length || b[0].gap - a[0].gap);
}
