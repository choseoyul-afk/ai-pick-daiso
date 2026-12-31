import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { compare, judge, statusOf } from "../src/compare.mjs";
const J = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const kinds = ["cream", "serum", "toner", "lip", "base", "eye"].map(J), [cream, serum, toner, lip, base, eye] = kinds;
const got = (k) => Object.fromEntries(k.top.map((t) => { const s = statusOf(t, k); if (k.mode === "company") return [t.id, s]; const j = judge(t, k.daiso, k.match); return [t.id, s === "few" || s === "none" ? s : `${s} ${j.best.id} ${j.best.same.length}/${j.real.length}`]; }));

test("전성분에 중복이 없고 출처가 있다", () => { for (const p of [cream, serum, toner].flatMap((k) => [...k.top, ...k.daiso])) { assert.equal(new Set(p.ingredients).size, p.ingredients.length, p.id); assert.match(p.ingredientSource, /^https:/); } });
test("주소로 쓰는 이름이 겹치지 않는다", () => { const ids = kinds.flatMap((k) => [k.key, ...k.top.map((t) => t.id)]); assert.equal(new Set(ids).size, ids.length); });
test("순위가 빠짐없이 있다 (세럼 6위는 5위와 합침)", () => {
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.deepEqual(cream.top.map((t) => t.rank), all); for (const k of [toner, lip, base, eye]) assert.deepEqual(k.top.map((t) => t.rank), all);
  assert.deepEqual(serum.top.map((t) => t.rank), all.filter((n) => n !== 6));
});
test("AI 인용문에 어느 AI, 어느 질문, 어느 주인지 있다", () => { for (const k of kinds) for (const q of [...k.top.flatMap((t) => t.quotes), ...k.direct.map((d) => d.quote)]) { assert.ok(q.ai && k.questions[q.question], q.text); assert.match(q.week, /^\d{4}-\d\d-\d\d$/); } });
test("같은 회사라고 한 제품에는 확인한 곳이 있다", () => { for (const t of [lip, base, eye].flatMap((k) => k.top)) if (t.same) assert.match(t.same.proofUrl, /^https:/); });
test("화면에 쓰는 크림 판정", () => assert.deepEqual(got(cream), { aestura: "yes vtpdrn 4/4", illiyoon: "yes fusidum 4/4", torriden: "few", drg: "yes fusidum 3/3", oasis: "few", squalane: "yes vtpdrn 3/3", bioheal: "no fusidum 1/2", sulwhasoo: "few", physiogel: "few", laroche: "yes fusidum 2/3" }));
test("화면에 쓰는 세럼 판정", () => assert.deepEqual(got(serum), { iope: "yes boncept 2/3", "torriden-serum": "yes editor 3/3", goodal: "yes dropbe 2/3", cosrx13: "dose cledam 4/4", cosrx23: "dose cledam 3/3", "innisfree-c": "yes dropbe 2/3", "innisfree-retinol": "yes boncept 3/3", numbuzin: "yes vtgluta 4/6", birch: "no editor 1/2" }));
test("화면에 쓰는 토너 판정", () => assert.deepEqual(got(toner), { "mochi-toner": "yes jm 2/2", "dokdo-toner": "few", "beplain-toner": "few", "abib-pad": "yes jmpad 2/3", "torriden-toner": "yes jm 3/3", "anua-pad": "no medipeel 1/2", "mediheal-pad": "no medipeel 1/2", "drdifferent-toner": "few", "celimax-pad": "yes calamine 2/3", "carrot-pad": "few" }));
test("화면에 쓰는 색조 개수", () => assert.deepEqual([lip, base, eye].map((k) => k.top.filter((t) => t.same).map((t) => t.id)), [["tonymoly", "peripera", "etude"], ["nuder"], ["curlfix", "simpliner", "clio-palette"]]));
test("다이소 대안을 찾은 개수와 AI 인용", () => { assert.deepEqual([lip, base, eye].map((k) => k.top.filter((t) => statusOf(t, k) !== "no").length), [5, 8, 9]); for (const t of [lip, base, eye].flatMap((k) => k.top)) if (t.alt) assert.ok(!t.same && t.alt.answers > 0 && t.alt.quote.text && /^https:/.test(t.alt.url), t.id); });
const every = kinds.flatMap((k) => k.top.map((t) => compare(t, k))), ins = J("insights");
test("비교 유형이 섞이지 않고, AI 별도 추천은 기준 충족으로 세지 않는다", () => {
  assert.equal(every.length, 59); assert.equal(every.filter((c) => c.met).length, 22);
  for (const c of every) { assert.equal(c.type === "ingredient", c.k.mode !== "company", c.t.id); if (["ai", "none"].includes(c.type)) assert.equal(c.met, false, c.t.id); if (c.type === "ingredient" && c.met) assert.ok(c.j.best.same.length >= 2 && c.j.best.same.length * 2 >= c.j.real.length); }
});
test("가격이 없으면 차이를 계산하지 않고, 있으면 정확하다", () => { assert.equal(every.filter((c) => !c.t.price).length, 12); for (const c of every) if (!c.t.price || !c.d) assert.equal(c.gap, null, c.t.id); else assert.equal(c.gap, c.t.price - c.d.price, c.t.id); });
test("AI별 개수와 주별 개수의 합이 같다", () => {
  assert.equal(ins.answers, 792); assert.equal(Object.values(ins.kinds).reduce((n, k) => n + k.answers, 0), 792);
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  for (const k of kinds) { assert.equal(ins.kinds[k.key].answers, k.answers, k.key); for (const t of k.top) { const p = ins.kinds[k.key].products[t.id]; assert.ok(p.total > 0, t.id); assert.equal(sum(p.ais), p.total, t.id); assert.equal(sum(p.weeks), p.total, t.id); } }
});
test("첫 화면의 키워드는 모두 결과가 있다", async () => { const { card, KEYWORDS } = await import("../src/render.mjs"); const q = every.map((c) => card(c, (p) => p, false, ins).match(/data-q="([^"]*)"/)[1]); for (const w of KEYWORDS) assert.ok(q.some((x) => x.includes(w)), w); });
test("추천 일치도는 같은 질문 안에서만 세고, 판정에 영향을 주지 않는다", async () => {
  const { agree } = await import("../src/render.mjs"); assert.equal(ins.questions.length, 33);
  for (const q of ins.questions) { assert.equal(new Set(q.asked).size, q.asked.length, q.slug); for (const x of [...q.top.map((t) => t.ais), ...Object.values(q.ours)]) { assert.equal(new Set(x).size, x.length); assert.ok(x.length <= q.asked.length && x.every((a) => q.asked.includes(a)), q.slug); } for (const v of Object.values(q.ours)) assert.ok(v.length <= q.top[0].ais.length, q.slug); }
  const n = (id) => agree(id, ins)[0]?.n; assert.deepEqual([n("aestura"), n("iope"), n("blackcushion")], [6, 5, 4]);
});
