import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { KINDS, pick } from "../scripts/refresh.mjs";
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
test("화면에 쓰는 크림 판정", () => assert.deepEqual(got(cream), { aestura: "yes vtpdrn 4/4", illiyoon: "yes fusidum 4/4", torriden: "few", drg: "yes fusidum 3/3", oasis: "few", squalane: "yes vtpdrn 3/3", bioheal: "no fusidum 1/2", sulwhasoo: "few", physiogel: "few", laroche: "yes fusidum-sos 2/3" }));
test("화면에 쓰는 세럼 판정", () => assert.deepEqual(got(serum), { iope: "yes boncept 2/3", "torriden-serum": "yes editor 3/3", goodal: "yes dropbe 2/3", cosrx13: "dose cledam 4/4", cosrx23: "dose cledam 3/3", "innisfree-c": "yes dropbe 2/3", "innisfree-retinol": "yes boncept 3/3", numbuzin: "yes vtgluta 4/6", birch: "no editor 1/2" }));
test("화면에 쓰는 토너 판정", () => assert.deepEqual(got(toner), { "mochi-toner": "yes jm 2/2", "dokdo-toner": "few", "beplain-toner": "few", "abib-pad": "yes jmpad 2/3", "torriden-toner": "yes jm 3/3", "anua-pad": "no medipeel 1/2", "mediheal-pad": "no medipeel 1/2", "drdifferent-toner": "few", "celimax-pad": "yes calamine 2/3", "carrot-pad": "few" }));
test("화면에 쓰는 색조 개수", () => assert.deepEqual([lip, base, eye].map((k) => k.top.filter((t) => t.same).map((t) => t.id)), [["tonymoly", "peripera", "etude"], ["nuder"], ["curlfix", "simpliner", "clio-palette"]]));
test("같은 질문 추천은 답변 2개 이상일 때만 충족이다", () => {
  const by = (s) => [lip, base, eye].map((k) => k.top.filter((t) => statusOf(t, k) === s).map((t) => t.id));
  assert.deepEqual(by("ask"), [["peripera", "juicy", "colorgram"], ["allnighter", "salmon", "alldaytight", "waterglow"], eye.top.map((t) => t.id)]);
  assert.deepEqual(by("yes"), [["tonymoly", "etude"], ["nuder"], []]); assert.deepEqual(by("feat"), [[], ["blackcushion", "killcover", "beglow"], []]);
  for (const k of [lip, base, eye]) for (const t of k.top) {
    for (const f of t.features) assert.ok(f.quote.text && f.quote.ai && k.questions[f.quote.question], `${t.id} ${f.name}`);
    if (t.features.length) assert.match(t.claimUrl, /^https:/, t.id);
    for (const a of [t.ask, t.one].filter(Boolean)) { assert.ok(k.questions[a.question] && k.questions[a.quote.question], t.id); assert.equal(a.of, 24, t.id); assert.equal(Object.values(a.byAi).reduce((x, y) => x + y, 0), a.answers, t.id); assert.ok(a.together <= Math.min(a.answers, a.top) && a.answers <= a.of && a.ais.length <= a.answers, t.id); }
    if (t.ask) assert.ok(t.ask.answers >= 2, t.id); if (t.one) assert.equal(t.one.answers, 1, t.id);
  }
});
test("다이소 크림과 세럼을 각각 13개 확인했다", () => assert.deepEqual([cream.daiso.length, serum.daiso.length, toner.daiso.length], [13, 13, 13]));
const every = kinds.flatMap((k) => k.top.map((t) => compare(t, k))), ins = J("insights");
test("비교 유형이 섞이지 않고, 성분표에서 확인한 것만 초록으로 센다", () => {
  assert.equal(every.length, 59); const n = (g) => every.filter((c) => c.grp === g).length;
  assert.deepEqual([n("ingredient"), n("ask"), n("ref"), n("none")], [15, 17, 8, 19]);
  for (const c of every) { assert.equal(c.type === "ingredient", c.k.mode !== "company", c.t.id); assert.equal(c.met, c.type === "ingredient" && c.st === "yes", c.t.id); assert.equal(!!c.d, c.grp !== "none", c.t.id); if (c.type === "ingredient" && c.met) assert.ok(c.j.best.same.length >= 2 && c.j.best.same.length * 2 >= c.j.real.length); }
});
test("가격이 없으면 차이를 계산하지 않고, 있으면 정확하다", () => { assert.equal(every.filter((c) => !c.t.price).length, 4); for (const c of every) if (!c.t.price || !c.d) assert.equal(c.gap, null, c.t.id); else assert.equal(c.gap, c.t.price - c.d.price, c.t.id); });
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
test("다이소를 말한 답변 수가 맞다", () => {
  const d = ins.daiso, sum = Object.values(d.byAi).reduce((a, b) => a + b, 0);
  assert.equal(d.each * ins.ais.length, ins.answers); assert.deepEqual(Object.keys(d.byAi).sort(), [...ins.ais].sort());
  assert.equal(sum, d.questions.reduce((a, q) => a + q.n, 0)); assert.equal(d.byAi.Claude, 33);
});
test("짝을 못 찾은 제품은 접어 두고, 화면에 충족이나 퍼센트를 쓰지 않는다", async () => {
  const { category, detail } = await import("../src/render.mjs"); const U = (p) => `/${p}`;
  for (const k of kinds) { const h = category(k, kinds, ins, U), miss = h.split('class="nofind"')[1] || ""; assert.equal((miss.match(/card miss/g) || []).length, every.filter((c) => c.k === k && !c.d).length); for (const t of k.top) assert.doesNotMatch(detail(t, k, ins, U) + h, /기준 충족|\d%<|undefined|NaN/, t.id); }
});
test("첫 화면의 대표 비교는 성분이 모두 맞고 1ml 값도 다이소가 싸다", async () => { const { lead } = await import("../src/render.mjs"), c = lead(every); assert.equal(c.grp, "ingredient"); assert.equal(c.j.best.same.length, c.j.real.length); assert.ok(c.gap > 0 && c.per[0] > c.per[1]); });
test("짝을 찾은 다이소 제품은 모두 다이소몰로 이어진다", async () => { const { buy } = await import("../src/buy.mjs"); for (const c of every) if (c.d) assert.match(buy(c.d)?.url || "", /^https:\/\/www\.daisomall\.co\.kr\//, c.d.name); });
test("짝을 찾은 다이소 제품은 모두 품번이 있고, 자료의 다이소몰 주소와 번호가 같다", async () => { const { code } = await import("../src/buy.mjs"), seen = new Map(); for (const c of every) if (c.d) { const x = code(c.d); assert.match(String(x?.no), /^1\d{6}$/, c.d.name); const m = c.d.url.match(/pdNo=(\d+)/); if (m) assert.equal(String(x.no), m[1], c.d.name); assert.equal(seen.get(x.no) ?? c.d.name, c.d.name); seen.set(x.no, c.d.name); } });
test("화면마다 GenRank 순위와 질문으로 가는 링크가 있다", async () => {
  const { home, category, detail, insights } = await import("../src/render.mjs"), U = (p) => `/${p}`, F = J("findings"), DA = J("daiso-answers"), h = home(kinds, ins, U, J("voices"), J("latest"), F, J("daiso-answers"), J("taste")), ai = insights(kinds, ins, U, J("voices"), F, DA, J("taste"));
  for (const k of kinds) { assert.ok(category(k, kinds, ins, U).includes(`/c/${k.category}"`), k.key); for (const t of k.top) assert.ok(detail(t, k, ins, U).includes(`/c/${k.category}"`), t.id); }
  assert.ok((h.match(/genrank\.com\/ko-kr\/q\//g) || []).length >= 2); assert.match(h, /genrank\.com\/ko-kr\/c\//); assert.ok((h.match(/<h2/g) || []).length <= 3, "첫 화면은 짧게"); for (const k of kinds) assert.ok(h.includes(`/c/${k.category}"`), k.key); for (const t of ["74개 중 70개", "4.2배", "7개예요", "16개 중 10개"]) assert.ok(h.includes(t), t); assert.ok(ins.questions.every((q) => ai.includes(`/q/${q.slug}"`)));
});
test("AI 분석의 질문 비교는 집계와 맞고, 다이소를 말한 AI에만 인용이 있다", () => {
  const v = J("voices"), D = ins.daiso, add = (a) => D.questions.reduce((n, q) => n + (q.ais[a] || 0), 0);
  for (const a of ins.ais) assert.equal(add(a), D.byAi[a], a);
  for (const x of v.questions) { const q = D.questions.find((y) => y.slug === x.slug); assert.ok(q, x.slug); assert.deepEqual(Object.keys(x.said).sort(), ins.ais.filter((a) => q.ais[a]).sort(), x.slug); for (const a of ins.ais) if (!q.ais[a]) assert.ok(q.other[a].length, `${x.slug} ${a}`); for (const s of Object.values(x.said)) { assert.ok(ins.weeks.includes(s.week)); assert.ok(s.text.length <= 60, s.text); } }
});
test("새 순위는 온전할 때만 받아들인다", () => {
  const tops = Object.fromEntries(kinds.map((k) => [k.key, k.top])), make = (week, shift = 0) => Object.fromEntries(KINDS.map((k) => [k, { week_start: week, previous_week: "2026-12-27", rankings: kinds.find((x) => x.key === k).top.map((t) => ({ slug: ins.kinds[k].products[t.id].slug, rank: t.rank + shift, previous_rank: t.rank })).concat([{ slug: "new-item", rank: 1, previous_rank: null }]) }]));
  const n = pick(make("2027-01-03", 1), tops, ins); assert.equal(n.week, "2027-01-03"); assert.equal(n.ranks.aestura.rank, 2); assert.equal(n.ranks.aestura.prev, 1);
  const bad = make("2027-01-03"); bad.lip.week_start = "2026-12-27"; assert.throws(() => pick(bad, tops, ins)); const few = make("2027-01-03"); few.eye.rankings = []; assert.throws(() => pick(few, tops, ins));
});
test("지금 순위 파일은 온전하다", () => { const now = J("latest"); assert.match(now.week, /^\d{4}-\d\d-\d\d$/); assert.ok(now.week >= ins.weeks.at(-1) && now.prev < now.week); const ids = new Set(every.map((c) => c.t.id)); for (const [id, r] of Object.entries(now.ranks)) { assert.ok(ids.has(id), id); assert.ok(Number.isInteger(r.rank) && r.rank > 0, id); } });
test("AI가 말한 성분을 빠짐없이 세고, 없는 성분마다 근거가 있다", async () => {
  const { verify, WHO } = await import("../src/found.mjs"), v = verify(kinds); assert.deepEqual([v.rows.length, v.all, v.ok, v.no, v.unknown], [29, 74, 70, 4, 2]); assert.equal(v.ok + v.no, v.all); for (const r of v.rows) if (r.dose) assert.ok(r.ok.some((x) => /비타민C/.test(x)), `${r.t.id}: 함량을 모르는 성분도 있음에 든다`);
  const need = v.rows.flatMap((r) => r.no.map((x) => `${r.t.id} ${x}`)).sort(); assert.deepEqual(Object.keys(WHO).sort(), need); for (const [ai, q, w] of Object.values(WHO)) assert.ok(ins.ais.includes(ai) && ins.weeks.includes(w) && kinds.some((k) => k.questions[q]) , q);
});
test("AI가 말하지 않은 제품은 성분이 확인됐고 답변에 0번 나왔다", async () => {
  const { missed } = await import("../src/found.mjs"), F = J("findings"), m = missed(kinds, F); assert.equal(m.length, 7); assert.equal(F.answers, ins.answers);
  for (const x of m) for (const c of x) { assert.equal(c.grp, "ingredient"); assert.equal(F.said[c.d.name], 0); } assert.deepEqual(new Set(every.filter((c) => c.grp === "ingredient").map((c) => c.d.name)), new Set(Object.keys(F.said)));
  for (const t of Object.values(F.talk)) assert.ok(t.ing <= t.n && t.price <= t.n);
});
test("59개 제품은 네 묶음에 한 번씩만 들어간다", async () => {
  const { tally } = await import("../src/render.mjs"), n = tally(every); assert.equal(new Set(every.map((c) => c.t.id)).size, 59);
  assert.deepEqual([n.ingredient, n.ask, n.ref, n.none], [15, 17, 8, 19]); assert.equal(n.ingredient + n.ask + n.ref + n.none, 59); assert.deepEqual([n.brand, n.feature, n.dose], [3, 3, 2]);
});
test("다이소가 나온 답변은 겹치지 않게 세고, 브랜드만 같은 것은 제품으로 세지 않는다", async () => {
  const { daisoBy } = await import("../src/found.mjs"), { agreeAll } = await import("../src/render.mjs"), F = J("findings"), A = J("daiso-answers").answers, id = (x) => x.ai + x.slug + x.week, L = daisoBy(ins, F);
  assert.equal(new Set([...A, ...F.silent].map(id)).size, A.length + F.silent.length); assert.equal(L.reduce((n, x) => n + x.n, 0), A.length + F.silent.length);
  assert.ok(A.every((x) => ["제품", "브랜드나 라인", "제품 이름 없음"].includes(x.scope))); assert.deepEqual(agreeAll(ins), { product: 5, brand: 1 });
});
test("색조도 단위가 같을 때만 같은 양의 값을 견준다", () => { const g = (id) => every.find((c) => c.t.id === id); assert.deepEqual(g("innisfree-brow").per.map(Math.round), [1833, 5000]); assert.equal(g("innisfree-brow").pu, "0.1g"); assert.deepEqual(g("blackcushion").per.map(Math.round), [2467, 333]); assert.equal(g("colorgram").per, null); });
test("추천과 언급 분류가 AI별, 질문별 집계와 같다", () => {
  const A = J("daiso-answers").answers; assert.equal(A.length, Object.values(ins.daiso.byAi).reduce((a, b) => a + b, 0));
  for (const q of ins.daiso.questions) for (const [ai, n] of Object.entries(q.ais)) assert.equal(A.filter((x) => x.ai === ai && x.slug === q.slug).length, n, `${ai} ${q.slug}`);
  assert.equal(new Set(A.map((x) => x.ai + x.slug + x.week)).size, A.length); for (const x of A) assert.ok(["추천", "언급"].includes(x.kind) && (x.kind === "언급" || x.why), x.item);
});

test("다이소 제품이 나온 질문 수를 AI마다 세고, 공유 그림이 화면마다 있다", async () => {
  const { reach } = await import("../src/found.mjs"), R = reach(ins, J("findings"), J("daiso-answers")), n = Object.fromEntries(R.ais.map((x) => [x.ai, x.n]));
  assert.deepEqual([R.of, R.only.length, n.Claude, n["네이버 AI 브리핑"], n["구글 AI 개요"], n.ChatGPT, n.Gemini, n["네이버 AI탭"]], [16, 10, 16, 4, 2, 1, 1, 1]); assert.ok(R.only.every((s) => R.by[s].has("Claude")));
  for (const k of kinds) for (const id of [k.key, ...k.top.map((t) => t.id)]) assert.ok(fs.existsSync(new URL(`../src/og/${id}.png`, import.meta.url)), id);
});

test("분석실 숫자는 데이터에서 나온다", async () => {
  const { illusion, survive } = await import("../src/lab.mjs"), { labFacts } = await import("../src/render.mjs"), T = J("taste"), I = illusion(every), S = survive(every), f = labFacts(kinds, ins, J("findings"), T);
  assert.deepEqual([I.of, I.rows.length, I.less.length, I.more.length, I.flip.map((x) => x.c.t.id).sort().join()], [40, 37, 28, 6, "illiyoon,innisfree-brow"]); assert.deepEqual([S.skin.ok, S.skin.n, S.make.ok, S.make.n], [15, 29, 17, 30]);
  assert.equal(f.gap.k.key, "eye"); assert.deepEqual([f.gap.tag.toFixed(1), f.gap.real.toFixed(1)], ["4.2", "1.3"]); assert.equal(f.ms, 7); for (const t of T) { assert.equal(t.answers, 132); assert.ok(t.only <= t.products && t.review <= 132 && t.price <= 132); }
});

// 아래는 실제로 만들고 실제로 고장 내 보는 검사입니다.
const ROOT = new URL("../", import.meta.url), { execFileSync, spawnSync } = await import("node:child_process"), os = await import("node:os"), path = await import("node:path"), { fileURLToPath } = await import("node:url");
test("화면마다 주소가 있고 제목, 설명, 대표 주소, 공유 그림이 내용과 맞는다", () => {
  const B = "https://example.com", D = new URL("dist-check/", ROOT); execFileSync(process.execPath, ["scripts/build.mjs", "--check"], { cwd: fileURLToPath(ROOT), env: { ...process.env, SITE_URL: B } });
  try {
    const read = (f) => fs.readFileSync(new URL(f, D), "utf8"), un = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"), one = (s, re) => un(s.match(re)?.[1] || "");
    const ids = every.map((c) => c.t.id), map = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].slice(B.length)), all = read("all/index.html"), seen = new Set(); assert.equal(ids.length, 59);
    for (const { t } of every) {
      const h = read(`${t.id}/index.html`), title = one(h, /<title>(.*?)<\/title>/); assert.ok(title.includes(t.name), title); assert.ok(one(h, /name="description" content="(.*?)"/).includes(t.name), t.id); assert.ok(one(h, /<h1[^>]*>(.*?)<\/h1>/).includes(t.name), t.id);
      assert.equal(one(h, /rel="canonical" href="(.*?)"/), `${B}/${t.id}/`); assert.equal(one(h, /property="og:image" content="(.*?)"/), `${B}/og/${t.id}.png`); assert.ok(fs.existsSync(new URL(`og/${t.id}.png`, D)), t.id); assert.ok(all.includes(`href="/${t.id}/"`), t.id); seen.add(title);
    }
    assert.equal(seen.size, 59); const made = fs.readdirSync(D, { recursive: true }).map((f) => "/" + String(f).split(path.sep).join("/")).filter((f) => f.endsWith("/index.html")).map((f) => f.slice(0, -10));
    assert.deepEqual(map.slice().sort(), made.filter((p) => p !== "/saved/").sort()); assert.equal(made.length, 71); assert.match(read("robots.txt"), /Allow: \/\nSitemap: https:\/\/example\.com\/sitemap\.xml/); assert.match(read("404.html"), /페이지를 찾지 못했어요/);
  } finally { fs.rmSync(D, { recursive: true, force: true }); }
});
// 저장소를 임시 폴더에 복사하고, 가짜 GenRank 응답을 끼워 넣어 갱신 스크립트를 그대로 실행합니다.
const MOCK = `import fs from "node:fs"; const later = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => later(f, 0, ...a);
const J = (f) => JSON.parse(fs.readFileSync("data/" + f + ".json")), ins = J("insights"), M = process.env.MODE; let n = 0;
globalThis.fetch = async (u) => { n++; if (M === "500" || (M === "late" && n > 4)) return new Response("x", { status: 500 }); if (M === "401") return new Response("x", { status: 401 }); if (M === "net" || (M === "once" && n === 2)) throw new TypeError("fetch failed " + process.env.GENRANK_API_KEY); if (M === "html") return new Response("<html>");
const k = ["cream", "serum", "toner", "lip", "base", "eye"].find((x) => String(u).includes("/" + J(x).category + "/")), r = J(k).top.map((t) => ({ slug: ins.kinds[k].products[t.id].slug, rank: t.rank, previous_rank: t.rank })); while (r.length < 12) r.push({ slug: "x" + r.length, rank: 20, previous_rank: null });
return new Response(JSON.stringify({ week_start: "2027-01-03", previous_week: "2026-12-27", rankings: M === "empty" ? [] : r })); };`;
const refresh = (mode, latest) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "refresh-")); try {
    for (const x of ["data", "scripts"]) fs.cpSync(new URL(x, ROOT), path.join(d, x), { recursive: true }); fs.writeFileSync(path.join(d, "mock.mjs"), MOCK); const f = path.join(d, "data/latest.json"), old = JSON.stringify({ week: "2026-12-27", prev: "2026-12-20", fresh: 0, ranks: { aestura: { rank: 1, prev: 1 } } });
    if (latest === null) fs.rmSync(f); else fs.writeFileSync(f, latest ?? old);
    const r = spawnSync(process.execPath, ["--import", "./mock.mjs", "scripts/refresh.mjs"], { cwd: d, encoding: "utf8", env: { ...process.env, MODE: mode, GENRANK_API_KEY: "TEST-KEY-12345", GITHUB_STEP_SUMMARY: "" } }); return { code: r.status, out: r.stdout + r.stderr, same: fs.existsSync(f) && fs.readFileSync(f, "utf8") === (latest ?? old), now: fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null };
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
};
test("순위를 받지 못하면 지난 자료를 그대로 두고, 기록에 키가 나오지 않는다", () => { for (const m of ["500", "401", "net", "html", "empty", "late"]) { const r = refresh(m); assert.equal(r.code, 1, m); assert.ok(r.same, m); assert.match(r.out, /지난 자료를 그대로 씁니다/); assert.ok(!r.out.includes("TEST-KEY"), m); } });
test("연결이 한 번 끊기면 다시 시도하고, 지난 자료가 없거나 깨졌으면 새 자료로 채운다", () => {
  for (const [m, latest] of [["once"], ["ok", null], ["ok", '{"week":']]) { const r = refresh(m, latest); assert.equal(r.code, 0, r.out); assert.equal(JSON.parse(r.now).week, "2027-01-03"); }
  const r = refresh("500", null); assert.equal(r.code, 1); assert.match(r.out, /지난 자료도 없습니다/);
});
test("README에 적은 검사 수와 화면 수, 꾸밈 코드가 실제와 같다", () => { const r = fs.readFileSync(new URL("README.md", ROOT), "utf8"), me = fs.readFileSync(new URL(import.meta.url), "utf8"); assert.equal(Number(r.match(/판정 검사 (\d+)개/)?.[1]), (me.match(/^test\(/gm) || []).length); assert.match(r, /화면 71개 만들기/);
  const css = fs.readFileSync(new URL("src/style.css", ROOT), "utf8"), tidy = (x) => x.replace(/\s+/g, ""), rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)], shown = [...r.match(/```css\n([\s\S]*?)```/)[1].matchAll(/^(.+?) \{ (.+?) \}/gm)]; assert.equal(shown.length, 5);
  for (const [, sel, body] of shown) for (const d of body.split("; ")) assert.ok(rules.some(([, a, b]) => tidy(a.split("*/").at(-1)).split(",").includes(tidy(sel)) && b.split(";").map(tidy).includes(tidy(d))), sel + " " + d); });
test("막대그래프에 쓰는 색 이름은 모두 꾸밈 파일에 있다", async () => { const { insights } = await import("../src/render.mjs"), css = fs.readFileSync(new URL("src/style.css", ROOT), "utf8"), h = insights(kinds, ins, (p) => `/${p}`, J("voices"), J("findings"), J("daiso-answers"), J("taste")), ill = h.slice(h.indexOf('id="illusion"'), h.indexOf('id="miss"')), used = new Set([...ill.matchAll(/<b class="(\w+)" style="width/g)].map((m) => m[1])); assert.ok(used.size >= 2); for (const c of used) assert.match(css, new RegExp(`\\.(ill )?${c}[,{]`), c); });
test("같은 뜻의 다른 말로 찾아도 같은 제품이 나온다", async () => {
  const { category } = await import("../src/render.mjs"), U = (p) => `/${p}/`;
  const js = fs.readFileSync(new URL("src/client.js", ROOT), "utf8"), a = js.indexOf("const SAME ="), b = js.indexOf("\n", js.indexOf("const hitWord =")), hit = new Function(js.slice(a, b) + "; return hitWord;")();
  const list = kinds.flatMap((k) => [...category(k, kinds, ins, U).matchAll(/data-q="(.*?)"/g)].map((m) => m[1])), find = (w) => list.filter((q) => hit(q, w)).length;
  for (const [x, y] of [["비타민씨", "비타민c"], ["hera", "헤라"], ["cushion", "쿠션"], ["파데", "파운데이션"], ["아이섀도우", "팔레트"], ["히알루론", "히알루론산"]]) { assert.ok(find(y) > 0, y); assert.equal(find(x), find(y), x); }
  for (const w of ["립스틱", "맥립스틱", "헤라쿠션", "속눈썹", "눈썹"]) assert.ok(find(w) > 0, w); for (const w of ["맥", "mac"]) assert.ok(find(w) === 1 && list.find((q) => hit(q, w)).startsWith("맥("), w); assert.equal(find("셀리맥스"), 1); for (const w of ["선크림", "블러셔", "아이크림", "달바", "메디큐브"]) assert.equal(find(w), 0, w);
});
