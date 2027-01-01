// data/*.json 으로 dist/ (배포용)와 preview/index.html (한 파일 미리보기)을 만듭니다. 외부 패키지가 필요 없습니다.
import fs from "node:fs";
import { category, checkPage, detail, everything, home, insights, josa, LEAD, missedPage, page, reason, saved, searchIndex, tally, useRanks, TITLE } from "../src/render.mjs";
import { compare } from "../src/compare.mjs";
import { missed, verify } from "../src/found.mjs";

const root = new URL("../", import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), "utf8");
const kinds = ["cream", "serum", "toner", "lip", "base", "eye"].map((k) => JSON.parse(read(`data/${k}.json`))), ins = JSON.parse(read("data/insights.json")), voices = JSON.parse(read("data/voices.json")), now = JSON.parse(read("data/latest.json")), F = JSON.parse(read("data/findings.json")), DA = JSON.parse(read("data/daiso-answers.json")), T = JSON.parse(read("data/taste.json")), css = read("src/style.css"), js = read("src/client.js");
const base = (process.env.SITE_URL || process.env.URL || "http://localhost:3000").replace(/\/$/, ""), week = kinds[0].week, checked = kinds.map((k) => k.checked).sort().at(-1);
const only = process.argv.includes("--check"), DIST = only ? "dist-check" : "dist"; // --check: 검사용으로 따로 만듭니다.
const write = (f, s) => { const u = new URL(f, root); fs.mkdirSync(new URL(".", u), { recursive: true }); fs.writeFileSync(u, s); };
const won = (n) => n.toLocaleString("ko-KR") + "원", ldj = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
useRanks(now);
const U = (p) => (p ? `/${p}/` : "/");
const crumb = (list) => ({ "@type": "BreadcrumbList", itemListElement: list.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: base + U(p) })) });
const total = kinds.reduce((n, k) => n + k.top.length, 0);

const describe = (t, k) => { const c = compare(t, k); return `AI 추천 ${t.rankLabel || t.rank}위 ${t.name}${c.d ? `, 다이소 ${josa(c.d.name, "과", "와")} 비교했어요.` : "의 다이소 비교 결과예요."} ${reason(c)}.${c.gap ? ` 가격은 ${won(c.gap)} 차이예요.` : ""}`; };
// 모든 화면을 한 목록으로 만들어 배포용과 미리보기에 같이 씁니다.
const V = verify(kinds), M = missed(kinds, F).length;
const pages = [
  { p: "", title: TITLE, desc: LEAD, body: (u) => home(kinds, ins, u, voices, now, F, DA, T), ld: [{ "@type": "WebSite", name: TITLE, url: base + "/", potentialAction: { "@type": "SearchAction", target: `${base}/all/?q={q}`, "query-input": "required name=q" } }] },
  { p: "all", title: `비교한 화장품 ${total}개 전체 | ${TITLE}`, desc: `AI가 추천한 화장품 ${total}개를 성분표와 AI 답변으로 다이소 제품과 비교했어요. 가격 차이순으로 볼 수 있어요.`, body: (u) => everything(kinds, ins, u), ld: [crumb([["처음", ""], ["전체", "all"]])] },
  { p: "ai", title: `AI 추천 분석실: 같은 질문, AI 6곳은 얼마나 다를까? | ${TITLE}`, desc: `ChatGPT, Gemini, Claude 등 AI 6곳의 화장품 추천 답변 ${ins.answers}개로 본 추천 취향 지도, 다이소 생존율, 가격 착시, AI가 놓친 다이소 제품이에요. 출처 GenRank.com.`, body: (u) => insights(kinds, ins, u, voices, F, DA, T), ld: [crumb([["처음", ""], ["AI 추천 분석실", "ai"]])] },
  { p: "check", title: `AI가 말한 성분, 진짜 들어 있을까? | ${TITLE}`, desc: `AI가 화장품을 추천하며 말한 성분 ${V.all}개 중 ${V.ok}개는 성분표에 있고 ${V.no}개는 찾지 못했어요. 제품마다 확인해 보세요.`, body: (u) => checkPage(kinds, ins, u), ld: [crumb([["처음", ""], ["성분 확인", "check"]])] },
  { p: "missed", title: `AI가 말하지 않은 다이소 제품 ${M}개 | ${TITLE}`, desc: `AI 추천템과 성분은 맞는데 AI 답변 ${ins.answers}개에 한 번도 나오지 않은 다이소 제품 ${M}개예요. 가격 차이와 성분을 비교해 보세요.`, body: (u) => missedPage(kinds, ins, u, F), ld: [crumb([["처음", ""], ["AI가 말하지 않은 제품", "missed"]])] },
  { p: "saved", title: `찜한 제품 | ${TITLE}`, desc: "찜한 화장품과 다이소 비교 결과, 찜했을 때와 지금 순위를 모아 봐요.", body: (u) => saved(u), ld: [crumb([["처음", ""], ["찜", "saved"]])] },
  ...kinds.map((k) => { const n = tally(k.top.map((t) => compare(t, k))); return { p: k.key, title: `AI가 추천한 ${josa(k.noun, "과", "와")} 다이소 제품 비교 | ${TITLE}`, desc: `AI가 추천한 ${k.noun} ${n.total}개 중 ${n.found}개를 비교할 다이소 제품과 이어 봤어요. 추천 이유와 가격 차이를 확인해 보세요.`, body: (u) => category(k, kinds, ins, u), ld: [crumb([["처음", ""], [k.tab, k.key]]), { "@type": "ItemList", itemListElement: k.top.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: base + U(t.id) })) }] }; }),
  ...kinds.flatMap((k) => k.top.map((t) => ({ p: t.id, title: `${t.name}, 다이소에도 있을까? | 성분과 가격 비교`, desc: describe(t, k), body: (u) => detail(t, k, ins, u), ld: [crumb([["처음", ""], [k.tab, k.key], [t.name, t.id]]), { "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: `${josa(t.name, "을", "를")} 다이소 제품으로 바꿔 볼 수 있나요?`, acceptedAnswer: { "@type": "Answer", text: `${describe(t, k)} 효과가 같다는 뜻은 아니에요.` } }] }] }))),
];
const common = { week, latest: now.week, checked, css, js };

fs.rmSync(new URL(`${DIST}/`, root), { recursive: true, force: true });
for (const x of pages) write(`${DIST}${U(x.p)}index.html`, page({ ...common, title: x.title, desc: x.desc, body: x.body(U), now: x.p, U, base, path: U(x.p), og: fs.existsSync(new URL(`src/og/${x.p}.png`, root)) ? `/og/${x.p}.png` : "/og.png", ld: ldj({ "@context": "https://schema.org", "@graph": x.ld }) }));
write(`${DIST}/404.html`, page({ ...common, title: `페이지를 찾지 못했어요 | ${TITLE}`, desc: "주소를 다시 확인해 주세요.", body: '<section class="page"><h1>페이지를 찾지 못했어요</h1><p>주소가 바뀌었거나 없는 제품이에요.</p><a class="btn wide" href="/">처음으로 가기</a></section>', U, base, path: "/404.html" }));
write(`${DIST}/search.json`, JSON.stringify(searchIndex(kinds, U, now)));
write(`${DIST}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
write(`${DIST}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter((x) => x.p !== "saved").map((x) => `<url><loc>${base}${U(x.p)}</loc><lastmod>${checked}</lastmod></url>`).join("")}</urlset>\n`);
fs.copyFileSync(new URL("src/og.png", root), new URL(`${DIST}/og.png`, root));
// 공유 그림: 화면마다 제품 이름과 가격이 든 그림을 씁니다(src/og/주소.png).
if (fs.existsSync(new URL("src/og/", root))) fs.cpSync(new URL("src/og/", root), new URL(`${DIST}/og/`, root), { recursive: true });

const H = (p) => `#${p || "home"}`;
if (!only) write("preview/index.html", page({ ...common, title: TITLE, desc: LEAD, U: H, body: pages.map((x, i) => `<div data-v="${x.p || "home"}"${i ? " hidden" : ""}>${x.body(H)}</div>`).join(""),
  js: `window.__idx=${JSON.stringify(searchIndex(kinds, H, now)).replace(/</g, "\\u003c")};{const v=[...document.querySelectorAll("[data-v]")];const show=()=>{const k=location.hash.slice(1),t=v.find(e=>e.dataset.v===k)||v[0];v.forEach(e=>e.hidden=e!==t);scrollTo(0,0)};window.__go=k=>{location.hash=k;show()};document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.className!=="skip"){e.preventDefault();__go(a.getAttribute("href").slice(1))}});addEventListener("hashchange",show);show()}` + js }));
const n = tally(kinds.flatMap((k) => k.top.map((t) => compare(t, k))));
console.log(`${base}: ${pages.length}개 화면, ${JSON.stringify(n)}`);
