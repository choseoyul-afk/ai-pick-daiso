// AI 추천 분석실의 계산. 화면 글과 숫자는 모두 여기서 나온 값을 씁니다.
export const median = (l) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// 가격 착시: 가격표로 본 차이(몇 배)와 같은 양으로 맞춘 차이. 용량 단위가 같고 가격이 모두 있는 짝만 셉니다.
export function illusion(list) {
  const rows = list.filter((c) => c.d && c.per && c.gap !== null).map((c) => ({ c, tag: c.t.price / c.d.price, real: c.per[0] / c.per[1] })), kinds = [...new Set(rows.map((x) => x.c.k))];
  return { rows, of: list.filter((c) => c.d).length, tag: median(rows.map((x) => x.tag)), real: median(rows.map((x) => x.real)), less: rows.filter((x) => x.real < x.tag * 0.95), more: rows.filter((x) => x.real > x.tag * 1.05), flip: rows.filter((x) => x.real < 1), kinds: kinds.map((k) => { const r = rows.filter((x) => x.c.k === k); return { k, n: r.length, tag: median(r.map((x) => x.tag)), real: median(r.map((x) => x.real)) }; }) };
}
// 다이소 생존율: 기준이 다른 두 비율을 합치지 않습니다. 기초는 성분 기준, 색조는 AI가 직접 추천했는지입니다.
export function survive(list) {
  const part = (f, g) => { const l = list.filter(f), ks = [...new Set(l.map((c) => c.k))]; return { n: l.length, ok: l.filter((c) => c.grp === g).length, kinds: ks.map((k) => ({ k, n: l.filter((c) => c.k === k).length, ok: l.filter((c) => c.k === k && c.grp === g).length })) }; };
  return { skin: part((c) => c.k.mode !== "company", "ingredient"), make: part((c) => c.k.mode === "company", "ask") };
}
