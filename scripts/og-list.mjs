// 공유 그림에 넣을 글을 data/*.json 에서 뽑습니다. 숫자를 손으로 적지 않습니다.
import fs from "node:fs";
import { compare } from "../src/compare.mjs";
import { daisoBy, missed, reach, verify } from "../src/found.mjs";
import { esc, reason, tally } from "../src/render.mjs";
const J = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url))), won = (n) => n.toLocaleString("ko-KR") + "원", kinds = ["cream", "serum", "toner", "lip", "base", "eye"].map(J), ins = J("insights"), F = J("findings"), DA = J("daiso-answers"), out = [];
for (const k of kinds) {
  const n = tally(k.top.map((t) => compare(t, k)));
  out.push({ id: k.key, h: `AI가 추천한 ${k.noun},<br>다이소에도 있을까?`, rows: [], s: `${n.total}개 중 ${n.found}개를 다이소 제품과 비교했어요` });
  for (const t of k.top) { const c = compare(t, k); out.push({ id: t.id, h: `${esc(t.name)},<br>다이소에도 있을까?`, rows: c.d ? [["AI 추천", esc(t.name), t.price ? won(t.price) : "가격 미확인", ""], ["다이소", esc(c.d.name), won(c.d.price), "d"]] : [["AI 추천", esc(t.name), t.price ? won(t.price) : "가격 미확인", ""]], g: c.d ? "" : " class=\"n\"", s: c.met ? `AI가 말한 성분 ${c.j.real.length}개 중 ${c.j.best.same.length}개가 다이소에도 있어요` : c.type === "ask" ? "같은 질문에 AI가 다이소 제품도 추천했어요" : c.type === "brand" ? "같은 회사가 다이소에도 같은 종류를 냈어요" : c.type === "feature" ? `AI가 말한 특징 ${c.f.all.length}개 중 ${c.f.ok.length}개가 비슷해요` : c.d ? "같은 성분은 있지만 함량은 확인할 수 없어요" : esc(reason(c)) }); }
}
const v = verify(kinds), R = reach(ins, F, DA);
out.push({ id: "check", h: "AI가 말한 성분,<br>진짜 들어 있을까?", rows: [["전성분", "성분표에서 찾음", `${v.ok}개`, ""], ["전성분", "찾지 못함", `${v.no}개`, "d"]], s: `AI가 말한 성분 ${v.all}개를 성분표와 맞춰 봤어요` });
out.push({ id: "ai", h: "AI 한 곳에만 물으면<br>다이소 제품을 놓치기 쉬워요", rows: R.ais.filter((x) => ["Claude", "ChatGPT"].includes(x.ai)).map((x) => ["", esc(x.ai), `${R.of}개 중 ${x.n}개`, ""]), s: "다이소 제품이 나온 질문을 AI마다 세어 봤어요" });
out.push({ id: "missed", h: `AI가 말하지 않은<br>다이소 제품 ${missed(kinds, F).length}개`, rows: [], s: `성분은 확인됐는데 답변 ${F.answers}개에 나오지 않았어요` });
process.stdout.write(JSON.stringify(out));
