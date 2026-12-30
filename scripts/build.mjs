// data/*.json 으로 dist/ (배포용)와 preview/index.html (한 파일 미리보기)을 만듭니다. 외부 패키지가 필요 없습니다.
import fs from "node:fs";
import { detail, home, page, TITLE } from "../src/render.mjs";
import { judge } from "../src/compare.mjs";

const root = new URL("../", import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), "utf8");
const data = JSON.parse(read("data/cream.json")), daiso = JSON.parse(read("data/daiso.json")), css = read("src/style.css");
const base = (process.env.SITE_URL || process.env.URL || "http://localhost:3000").replace(/\/$/, ""), week = data.week;
const write = (f, s) => { const u = new URL(f, root); fs.mkdirSync(new URL(".", u), { recursive: true }); fs.writeFileSync(u, s); };
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
const yes = data.top.filter((t) => judge(t, daiso, data.match).status === "yes").length;
const homeDesc = `AI가 추천한 크림 TOP 10 중 같은 성분이 다이소에도 있는 건 ${yes}개. AI가 꼽은 이유를 성분으로 찾아 다이소 크림과 비교합니다. 출처 GenRank.com.`;

fs.rmSync(new URL("dist/", root), { recursive: true, force: true });
write("dist/index.html", page({ title: TITLE, desc: homeDesc, body: home(data, daiso, (s) => `/${s}/`), week, homeLink: "/", css, base, path: "/" }));
for (const t of data.top) {
  const j = judge(t, daiso, data.match);
  const desc = j.status === "yes" ? `AI가 ${t.name}을 꼽은 성분 이유 ${j.real.length}개 중 ${j.best.same.length}개가 다이소 ${j.best.name}에도 들어 있습니다.` : `AI 추천 ${t.rank}위 ${t.name}. AI가 말한 성분 이유가 적어 다이소 크림과 비교하지 않았습니다.`;
  write(`dist/${t.id}/index.html`, page({ title: `${t.name}, 다이소로 바꿔도 될까?`, desc, body: detail(t, data, daiso, "/"), week, homeLink: "/", css, base, path: `/${t.id}/`, ld: ld({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: `${t.name}과 같은 성분이 든 다이소 크림이 있나요?`, acceptedAnswer: { "@type": "Answer", text: desc } }] }) }));
}
write("dist/404.html", page({ title: "페이지를 찾지 못했어요", desc: "주소를 다시 확인해 주세요.", body: '<section class="first"><h1>페이지를 찾지 못했어요</h1><p class="lead"><a href="/">처음으로 돌아가기</a></p></section>', week, homeLink: "/", css, base, path: "/404.html" }));
write("dist/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
write("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["/", ...data.top.map((t) => `/${t.id}/`)].map((p) => `<url><loc>${base}${p}</loc><lastmod>${data.checked}</lastmod></url>`).join("")}</urlset>\n`);
if (fs.existsSync(new URL("src/og.png", root))) fs.copyFileSync(new URL("src/og.png", root), new URL("dist/og.png", root));

const views = `<div data-v="home">${home(data, daiso, (s) => `#${s}`)}</div>` + data.top.map((t) => `<div data-v="${t.id}" hidden>${detail(t, data, daiso, "#home")}</div>`).join("");
write("preview/index.html", page({ title: "AI 추천템, 다이소로", desc: homeDesc, body: views, week, homeLink: "#home", css,
  script: `<script>{const go=()=>{const v=[...document.querySelectorAll("[data-v]")],k=location.hash.slice(1),t=v.find(e=>e.dataset.v==k)||v[0];v.forEach(e=>e.hidden=e!=t);scrollTo(0,0)};document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(a){e.preventDefault();location.hash=a.getAttribute("href");go()}});addEventListener("hashchange",go);go()}</script>` }));
console.log(`dist: 상세 ${data.top.length}쪽, 있음 ${yes}개, 기준 주 ${week}, 주소 ${base}`);
