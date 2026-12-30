import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { judge } from "../src/compare.mjs";
const J = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url)));
const data = J("cream.json"), daiso = J("daiso.json");
test("전성분에 중복이 없고 출처가 있다", () => { for (const p of [...data.top, ...daiso]) { assert.equal(new Set(p.ingredients).size, p.ingredients.length, p.id); assert.match(p.ingredientSource, /^https:/); } });
test("순위는 1위부터 10위까지 빠짐없이 있다", () => assert.deepEqual(data.top.map((t) => t.rank), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
test("화면에 쓰는 판정", () => {
  const got = Object.fromEntries(data.top.map((t) => { const j = judge(t, daiso, data.match); return [t.id, j.status === "yes" ? `${j.best.id} ${j.best.same.length}/${j.real.length}` : j.status]; }));
  assert.deepEqual(got, { aestura: "vtpdrn 4/4", illiyoon: "fusidum 4/4", torriden: "few", drg: "fusidum 3/3", oasis: "few", squalane: "vtpdrn 3/3", bioheal: got.bioheal, sulwhasoo: "few", physiogel: "few", laroche: "fusidum 2/3" });
  assert.match(got.bioheal, / 1\/2$/);
});
