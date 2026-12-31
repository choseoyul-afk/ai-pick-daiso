// 판정 규칙은 이 파일에만 있습니다.
const has = (p, re) => p.ingredients.filter((x) => re.test(x));
export const names = (p, pattern) => has(p, new RegExp(pattern));

// 기초: AI가 이유로 말한 성분이 다이소 제품에도 있는지 봅니다.
export function judge(top, daiso, match) {
  const re = (r) => new RegExp(match[r]);
  // AI가 말했고 성분표에도 있는 성분만 이유로 셉니다.
  const real = top.reasons.filter((r) => has(top, re(r)).length), missing = top.reasons.filter((r) => !real.includes(r));
  const list = daiso.filter((d) => (d.unit || "ml") === (top.unit || "ml")).map((d) => ({ ...d, same: real.filter((r) => has(d, re(r)).length), shared: top.ingredients.filter((x) => d.ingredients.includes(x)).length }))
    .sort((a, b) => b.same.length - a.same.length || b.shared - a.shared);
  // 겹치는 이유가 2개 이상이고, 전체 이유의 절반 이상이어야 "있음"입니다. 토너는 토너끼리, 패드는 패드끼리 봅니다.
  // 성분표를 못 찾았으면 none, AI가 말한 성분 이유가 2개 미만이면 few로 두고 판정하지 않습니다.
  // AI가 "비타민C 23%"처럼 함량을 이유로 들었으면 성분표만으로 판정하지 않습니다.
  const n = list[0].same.length;
  const status = !top.ingredients.length ? "none" : real.length < 2 ? "few" : n < 2 || n * 2 < real.length ? "no" : top.dose ? "dose" : "yes";
  return { real, missing, list, best: list[0], status };
}

// 색조: 같은 회사가 다이소에도 같은 종류를 냈는지 봅니다. 없으면 AI가 추천한 같은 종류의 다이소 제품(alt)을 보여줍니다. 제품과 성분이 같다는 뜻은 아닙니다.
export const statusOf = (t, data) => (data.mode === "company" ? (t.same ? "yes" : t.alt ? "alt" : "no") : judge(t, data.daiso, data.match).status);
