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

// 색조: 성분보다 사용감이 중요해서 GenRank 답변으로 봅니다.
// 1순위(ask): AI 추천템이 가장 많이 나온 질문에, 다이소 제품도 답변 2개 이상에서 추천됐는지 봅니다.
// 참고(same): 없으면 같은 회사가 다이소에도 낸 같은 종류를 봅니다.
// 참고(feat): 둘 다 없으면 AI가 말한 특징이 제품 설명에도 2개 이상, 절반 이상 있는지 봅니다. 파는 쪽이 쓴 설명입니다.
export const traits = (t) => { const all = t.features || [], ok = all.filter((f) => f.ok); return { all, ok, met: ok.length >= 2 && ok.length * 2 >= all.length }; };
export const MIN_ANSWERS = 2;
export const statusOf = (t, data) => (data.mode === "company" ? (t.ask && t.ask.answers >= MIN_ANSWERS ? "ask" : t.same ? "yes" : t.feat && traits(t).met ? "feat" : "no") : judge(t, data.daiso, data.match).status);

// 용량: 기초는 ml(패드는 매), 색조는 "15g 2개"처럼 적힌 글에서 읽습니다. 1g이 안 되는 제품은 0.1g 값으로 견줍니다.
export const amount = (p) => { if (p.ml) return { n: p.ml, u: p.unit || "ml" }; const m = /^([\d.]+)(g|ml)(?: (\d+)개)?$/.exec(p.size || ""); return m ? { n: m[1] * (m[3] || 1), u: m[2] } : null; };

// 화면에 쓰는 비교 결과를 한 곳에서 만듭니다.
// type: ingredient(성분 비교) | ask(같은 질문 추천) | brand(동일 브랜드) | feature(특징 참고) | none(못 찾음)
export function compare(t, k) {
  const st = statusOf(t, k), co = k.mode === "company", j = co ? null : judge(t, k.daiso, k.match), f = co ? traits(t) : null;
  const type = !co ? "ingredient" : { ask: "ask", yes: "brand", feat: "feature", no: "none" }[st];
  const d = co ? { ask: t.ask, yes: t.same, feat: t.feat, no: null }[st] : st === "yes" || st === "dose" ? j.best : null;
  // 근거의 세기가 다르므로 묶어서 "충족"이라고 하지 않고 나눠 보여줍니다.
  // grp: ingredient(성분표에서 확인) | ask(AI 답변에서 발견) | ref(참고만: 함량 미확인, 같은 회사, 특징) | none(짝 못 찾음)
  const grp = !d ? "none" : !co && st === "yes" ? "ingredient" : type === "ask" ? "ask" : "ref";
  const gap = d && t.price && d.price ? t.price - d.price : null;
  // 용량 단위가 같을 때만 1ml(1매) 값을 비교합니다.
  const A = d && amount(t), B = d && amount(d), small = A && B && Math.min(A.n, B.n) < 1 ? 0.1 : 1;
  const per = A && B && A.u === B.u && t.price && d.price ? [(t.price / A.n) * small, (d.price / B.n) * small] : null, pu = per ? `${small}${A.u}` : "";
  return { t, k, st, type, d, j, f, gap, per, pu, grp, met: grp === "ingredient" };
}
