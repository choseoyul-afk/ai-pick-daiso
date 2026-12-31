// data/*.json 으로 dist/ (배포용)와 preview/index.html (한 파일 미리보기)을 만듭니다. 외부 패키지가 필요 없습니다.
import fs from "node:fs";
import { detail, headline, home, josa, page, tail, TITLE, yesCount } from "../src/render.mjs";
import { judge, statusOf } from "../src/compare.mjs";

const root = new URL("../", import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), "utf8");
const kinds = ["cream", "serum", "toner", "lip", "base", "eye"].map((k) => JSON.parse(read(`data/${k}.json`))), css = read("src/style.css");
const base = (process.env.SITE_URL || process.env.URL || "http://localhost:3000").replace(/\/$/, ""), week = kinds[0].week;
const sub = `AI가 추천한 화장품 ${kinds.reduce((n, k) => n + k.top.length, 0)}개를 다이소 제품과 비교했어요`;
const write = (f, s) => { const u = new URL(f, root); fs.mkdirSync(new URL(".", u), { recursive: true }); fs.writeFileSync(u, s); };
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const at = (k) => (k.key === "cream" ? "/" : `/${k.key}/`);
const homeDesc = (k) => `AI가 추천한 ${k.noun} ${headline(k)} ${tail(k)} ${yesCount(k)}개. AI가 꼽은 이유를 하나씩 확인해 다이소 제품과 비교합니다. 출처 GenRank.com.`;
const describe = (t, k) => {
  const st = statusOf(t, k);
  if (k.mode === "company") return t.same ? `${josa(t.name, "을", "를")} 만든 회사가 다이소에도 ${t.same.name}(${t.same.price.toLocaleString("ko-KR")}원) 제품을 냈습니다.` : t.alt ? `AI 추천 ${t.rank}위 ${t.name}. 같은 회사 제품은 없지만, AI가 추천한 같은 종류의 다이소 제품으로 ${t.alt.name}(${t.alt.price.toLocaleString("ko-KR")}원)이 있습니다.` : `AI 추천 ${t.rank}위 ${t.name}. 다이소에서 같은 회사의 ${josa(t.type, "은", "는")} 찾지 못했습니다.`;
  const j = judge(t, k.daiso, k.match);
  if (st === "yes") return `AI가 ${josa(t.name, "을", "를")} 꼽은 성분 이유 ${j.real.length}개 중 ${j.best.same.length}개가 다이소 ${j.best.name}에도 들어 있습니다.`;
  if (st === "dose") return `${josa(t.name, "과", "와")} 같은 성분이 다이소 ${j.best.name}에도 있지만, AI가 이유로 든 ${t.dose}% 함량은 확인할 수 없습니다.`;
  if (st === "no") return `AI 추천 ${t.rank}위 ${t.name}. AI가 꼽은 성분 이유가 2개 이상, 절반 이상 겹치는 다이소 제품은 찾지 못했습니다.`;
  if (st === "none") return `AI 추천 ${t.rank}위 ${t.name}. 공개된 전성분을 찾지 못해 다이소 제품과 비교하지 않았습니다.`;
  return `AI 추천 ${t.rank}위 ${t.name}. AI가 말한 성분 이유가 적어 다이소 제품과 비교하지 않았습니다.`;
};

fs.rmSync(new URL("dist/", root), { recursive: true, force: true });
for (const k of kinds) {
  write(`dist${at(k)}index.html`, page({ title: k.key === "cream" ? TITLE : `${TITLE}: ${k.tab}`, desc: homeDesc(k), body: home(k, kinds, (s) => `/${s}/`, at), week, homeLink: "/", sub, css, base, path: at(k) }));
  for (const t of k.top) {
    const desc = describe(t, k), q = k.mode === "company" ? `${josa(t.name, "과", "와")} 같은 종류의 다이소 제품이 있나요?` : `${josa(t.name, "과", "와")} 같은 성분이 든 다이소 제품이 있나요?`;
    write(`dist/${t.id}/index.html`, page({ title: `${t.name}, 다이소로 바꿔도 될까?`, desc, body: detail(t, k, at(k)), week, homeLink: "/", sub, css, base, path: `/${t.id}/`, ld: ld({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: desc } }] }) }));
  }
}
write("dist/404.html", page({ title: "페이지를 찾지 못했어요", desc: "주소를 다시 확인해 주세요.", body: '<section class="first"><h1>페이지를 찾지 못했어요</h1><p class="lead"><a href="/">처음으로 돌아가기</a></p></section>', week, homeLink: "/", sub, css, base, path: "/404.html" }));
write("dist/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
write("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${kinds.flatMap((k) => [at(k), ...k.top.map((t) => `/${t.id}/`)].map((p) => `<url><loc>${base}${p}</loc><lastmod>${k.checked}</lastmod></url>`)).join("")}</urlset>\n`);
if (fs.existsSync(new URL("src/og.png", root))) fs.copyFileSync(new URL("src/og.png", root), new URL("dist/og.png", root));

const views = kinds.map((k) => `<div data-v="${k.key}"${k.key === "cream" ? "" : " hidden"}>${home(k, kinds, (s) => `#${s}`, (x) => `#${x.key}`)}</div>` + k.top.map((t) => `<div data-v="${t.id}" hidden>${detail(t, k, `#${k.key}`)}</div>`).join("")).join("");
write("preview/index.html", page({ title: TITLE, desc: homeDesc(kinds[0]), body: views, week, homeLink: "#cream", sub, css,
  script: `<script>{const go=()=>{const v=[...document.querySelectorAll("[data-v]")],k=location.hash.slice(1),t=v.find(e=>e.dataset.v==k)||v[0];v.forEach(e=>e.hidden=e!=t);scrollTo(0,0)};document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();location.hash=a.getAttribute("href");go()}});addEventListener("hashchange",go);go()}</script>` }));
console.log(`${base}, 기준 주 ${week}: ${kinds.map((k) => `${k.tab} ${k.top.length}개 중 ${yesCount(k)}개`).join(", ")}`);
