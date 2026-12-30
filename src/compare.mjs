// 판정 규칙은 이 파일에만 있습니다.
const has = (p, re) => p.ingredients.filter((x) => re.test(x));

export function judge(top, daiso, match) {
  const re = (r) => new RegExp(match[r]);
  // AI가 말했고 성분표에도 있는 성분만 이유로 셉니다.
  const real = top.reasons.filter((r) => has(top, re(r)).length), missing = top.reasons.filter((r) => !real.includes(r));
  const list = daiso.map((d) => ({ ...d, same: real.filter((r) => has(d, re(r)).length), shared: top.ingredients.filter((x) => d.ingredients.includes(x)).length }))
    .sort((a, b) => b.same.length - a.same.length || b.shared - a.shared);
  // 성분 이유가 2개 이상일 때만 판정하고, 절반 이상 겹치면 "있음"입니다.
  const status = real.length < 2 ? "few" : list[0].same.length * 2 >= real.length ? "yes" : "no";
  return { real, missing, list, best: list[0], status };
}
export const names = (p, pattern) => has(p, new RegExp(pattern));
