// [크림용] 크림 TOP 10에 대해 "AI가 꼽은 이유에 성분이 나오는지" 확인합니다.
// GitHub Actions 의 "GenRank 데이터 받기" 버튼으로 실행합니다. (최근 4주 답을 받아 3분쯤 걸립니다)
// API 키는 GitHub Secrets 의 GENRANK_API_KEY 에서만 읽습니다. 이 파일에 키를 적지 마세요.
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.GENRANK_BASE || "https://www.genrank.com/api/v2";
const OUT = "genrank-data";
const CREAM = ["beauty-moisturizer-best-general", "beauty-moisturizer-best-general-2", "beauty-moisturizer-best-general-3", "beauty-moisturizer-best-general-4", "beauty-moisturizer-best-general-5", "beauty-moisturizer-transactional-general"];

// 2026-12-27 주 크림 및 로션 TOP 10. [화면 이름, 답변에서 찾을 말(모두 들어 있어야 함)]
const TOP10 = [
  ["에스트라 아토베리어365 크림", [/아토베리어|atobarrier/i]],
  ["일리윤 세라마이드 아토 집중 크림", [/일리윤|illiyoon/i, /아토|ato/i]],
  ["토리든 다이브인 수딩 크림", [/토리든|torriden/i, /크림|cream/i]],
  ["닥터지 레드 블레미쉬 수딩 크림", [/닥터지|dr\.?\s?g/i, /블레미쉬|blemish/i]],
  ["에스네이처 아쿠아 오아시스 수분 젤크림", [/에스네이처|s\.?nature/i, /오아시스|oasis/i]],
  ["에스네이처 아쿠아 스쿠알란 수분크림", [/에스네이처|s\.?nature/i, /스쿠알란|squalane/i]],
  ["바이오힐 보 3D 리프팅 크림", [/바이오힐|bioheal/i]],
  ["설화수 탄력크림", [/설화수|sulwhasoo/i, /탄력/]],
  ["피지오겔 DMT 페이셜 크림", [/피지오겔|physiogel/i]],
  ["라로슈포제 시카플라스트 밤 B5+", [/시카플라스트|cicaplast/i]],
];
const INGREDIENTS = ["세라마이드", "히알루론산", "스쿠알란", "판테놀", "병풀", "시카", "마데카소사이드", "콜레스테롤", "지방산", "나이아신아마이드", "펩타이드", "콜라겐", "글리세린", "시어버터", "유산균", "프로바이오틱스", "레티놀", "아데노신", "인삼", "홍삼", "알란토인", "티트리", "베타글루칸", "비타민"];

const key = (process.env.GENRANK_API_KEY || "").trim();
// 화면과 파일에 나가는 모든 글에서 키를 지웁니다.
const clean = (t) => { const x = String(t); return key ? x.split(key).join("***").split(encodeURIComponent(key)).join("***") : x; };
const log = (...a) => console.log(clean(a.join(" ")));
const summary = (t) => { if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, clean(t) + "\n"); };
if (!key) {
  log("GENRANK_API_KEY 가 비어 있습니다.");
  summary("## 키를 찾지 못했어요\n\nSettings → Secrets and variables → Actions 에 `GENRANK_API_KEY` 를 넣고 다시 실행해 주세요.");
  process.exit(1);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let gap = 6500; // 요청 사이 간격. 키의 1분 한도를 보고 줄입니다.
async function get(p, params = {}) {
  const url = new URL(BASE + p);
  for (const [k, v] of Object.entries({ language: "ko", ...params })) url.searchParams.set(k, v);
  for (let i = 0; i < 3; i++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
    if (res.status === 429 || res.status === 503) {
      const w = Number(res.headers.get("Retry-After")) || 30;
      if (w > 120) throw new Error("오늘 한도를 다 썼습니다. 내일 다시 실행해 주세요.");
      log(`  ${w}초 기다립니다.`); await sleep(w * 1000); continue;
    }
    const perMin = Number(res.headers.get("X-RateLimit-Limit"));
    if (perMin > 0) gap = Math.ceil(66000 / perMin);
    const t = await res.text();
    if (res.status === 401 || res.status === 403) throw new Error(`${res.status} 키가 맞지 않습니다. Secrets 의 GENRANK_API_KEY 를 확인해 주세요.`);
    if (!res.ok) throw new Error(`서버 응답 ${res.status}`);
    try { return JSON.parse(t); } catch { throw new Error("서버 응답을 읽지 못했습니다."); }
  }
  throw new Error("세 번 시도했지만 받지 못했습니다.");
}
const save = (n, j) => fs.writeFileSync(path.join(OUT, n), clean(JSON.stringify(j, null, 1)));
const answers = [], failed = [];
fs.mkdirSync(OUT, { recursive: true });

try { save("ranking-cream.json", await get("/categories/products-beauty-moisturizer/rankings", { limit: 20 })); log("크림 순위 저장"); }
catch (e) { failed.push(`크림 순위: ${e.message}`); log("크림 순위 실패:", e.message); }

const back = (d, n) => new Date(Date.parse(d + "T00:00:00Z") - n * 7 * 864e5).toISOString().slice(0, 10);
for (const slug of CREAM) {
  let latest = "";
  for (let n = 0; n < 4; n++) {
    await sleep(process.env.GENRANK_BASE ? 0 : gap); // 1분 한도에 맞춤
    try {
      const j = await get(`/questions/${slug}/results`, n ? { week: back(latest, n) } : {});
      if (!n) latest = j.week_start;
      save(`${slug}_${j.week_start}.json`, j);
      const name = Object.fromEntries((j.models ?? []).map((m) => [m.model_id, m.name]));
      for (const r of j.responses ?? []) if (r.status === "ok" && r.response_text) answers.push({ slug: slug + j.week_start, ai: name[r.model_id] ?? r.model_id, text: r.response_text });
      log(`${slug} ${j.week_start} 저장`);
    } catch (e) {
      log(`${slug} ${n}주 전 실패:`, e.message);
      if (!n) { failed.push(`${slug}: ${e.message}`); break; } // 옛날 주는 측정하지 않았을 수 있음
    }
  }
}

// 제품이 나온 줄부터 다음 제품이 나오기 전까지(최대 6줄)를 그 제품의 이유로 봅니다. 대략적인 확인용입니다.
const hit = (line, pats) => pats.every((p) => p.test(line));
const rows = [];
const out = [`AI 답 ${answers.length}개를 읽었습니다.`, ""];
let withReason = 0;
TOP10.forEach(([label, pats], i) => {
  const count = {}, ais = new Set();
  for (const a of answers) {
    const lines = a.text.split(/\n+/);
    lines.forEach((l, n) => {
      if (!hit(l, pats)) return;
      ais.add(a.ai);
      const block = [l];
      for (const x of lines.slice(n + 1, n + 7)) { if (TOP10.some(([, p]) => hit(x, p))) break; block.push(x); }
      // 제품 이름에 든 "세라마이드" 같은 말은 이유로 세지 않습니다.
      const t = label.split(" ").filter((w) => w.length > 1).reduce((x, w, k) => (k ? x.replace(w, " ") : x), block.join(" "));
      for (const g of INGREDIENTS) if (t.includes(g)) (count[g] ??= new Set()).add(a.slug + a.ai);
    });
  }
  const list = Object.entries(count).map(([g, s]) => [g, s.size]).sort((x, y) => y[1] - x[1]);
  if (list.length >= 2) withReason++;
  rows.push(`| ${i + 1} | ${label} | ${ais.size} | ${list.map(([g, n]) => `${g}(${n})`).join(", ") || "없음"} |`);
  out.push(`${i + 1}. ${label}`, `   말한 AI: ${[...ais].join(", ") || "없음"}`, `   성분 이유: ${list.map(([g, n]) => `${g}(${n})`).join(", ") || "없음"}`);
});
out.push("", `성분 이유가 2개 이상 나온 제품: 10개 중 ${withReason}개`);
fs.writeFileSync(path.join(OUT, "result.txt"), clean(out.join("\n")));
log("\n" + out.join("\n"));
summary([
  "## [크림용] 크림 TOP 10, AI가 꼽은 이유에 성분이 나올까", "",
  `**성분 이유가 2개 이상 나온 제품: 10개 중 ${withReason}개** (AI 답 ${answers.length}개를 읽음)`, "",
  "| 순위 | 제품 | 말한 AI 수 | 성분 이유 (답 개수) |", "|---|---|---|---|", ...rows, "",
  ...(failed.length ? ["### 받지 못한 것", "", ...failed.map((f) => `- ${f}`), ""] : []),
  "아래 Artifacts 의 **genrank-data** 를 누르면 압축 파일로 받습니다.", "", "출처: [GenRank.com](https://www.genrank.com/ko-kr)",
].join("\n"));
if (!answers.length) { log("AI 답을 하나도 받지 못했습니다."); process.exit(1); }
