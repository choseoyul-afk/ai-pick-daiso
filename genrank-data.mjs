// GenRank 에서 화장품 종류별 순위와 AI 답변(최근 4주)을 받습니다.
// GitHub Actions 의 "GenRank 데이터 받기" 버튼으로 실행합니다.
// API 키는 GitHub Secrets 의 GENRANK_API_KEY 에서만 읽습니다. 이 파일에 키를 적지 마세요.
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.GENRANK_BASE || "https://www.genrank.com/api/v2";
const OUT = "genrank-data";
const KINDS = { cream: "moisturizer", serum: "serum", toner: "toner", sun: "suncare", mask: "masks", lip: "lip", base: "base-makeup", eye: "eye-makeup" };
const WEEKS = 4;
const want = (process.env.KINDS || "").split(/[\s,]+/).filter(Boolean), kinds = want.length ? want : Object.keys(KINDS);
const wrong = kinds.filter((k) => !Object.hasOwn(KINDS, k));
if (wrong.length) { console.log("모르는 종류입니다. 쓸 수 있는 종류:", Object.keys(KINDS).join(" ")); process.exit(1); }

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
const failed = [], rows = [];
let total = 0;
const wait = () => sleep(process.env.GENRANK_BASE ? 0 : gap); // 1분 한도에 맞춤
const back = (d, n) => new Date(Date.parse(d + "T00:00:00Z") - n * 7 * 864e5).toISOString().slice(0, 10);
// 응답 안 어디에 있든 질문 slug 를 모읍니다.
const slugs = (o, set = new Set()) => {
  if (Array.isArray(o)) o.forEach((x) => slugs(x, set));
  else if (o && typeof o === "object") { if (typeof o.slug === "string" && /^[a-z0-9-]+$/.test(o.slug)) set.add(o.slug); Object.values(o).forEach((x) => slugs(x, set)); }
  return [...set];
};

for (const kind of kinds) {
  const cat = `products-beauty-${KINDS[kind]}`, dir = path.join(OUT, kind);
  fs.mkdirSync(dir, { recursive: true });
  const save = (n, j) => fs.writeFileSync(path.join(dir, n), clean(JSON.stringify(j, null, 1)));
  let qs = [], n = 0;
  try {
    await wait(); save("ranking.json", await get(`/categories/${cat}/rankings`, { limit: 20 }));
    await wait(); const j = await get(`/categories/${cat}/questions`); save("questions.json", j); qs = slugs(j);
    if (!qs.length) throw new Error("질문 목록이 비어 있습니다.");
  } catch (e) { failed.push(`${kind}: ${e.message}`); log(kind, "실패:", e.message); }
  for (const slug of qs) {
    let latest = "";
    for (let w = 0; w < WEEKS; w++) {
      await wait();
      try {
        const j = await get(`/questions/${slug}/results`, w ? { week: back(latest, w) } : {});
        if (!w) latest = j.week_start;
        save(`${slug}_${j.week_start}.json`, j);
        n += (j.responses ?? []).filter((r) => r.status === "ok" && r.response_text).length;
      } catch (e) {
        log(`${slug} ${w}주 전 실패:`, e.message);
        if (!w) { failed.push(`${slug}: ${e.message}`); break; } // 옛날 주는 측정하지 않았을 수 있음
      }
    }
  }
  total += n;
  log(`${kind}: 질문 ${qs.length}개, AI 답 ${n}개`);
  rows.push(`| ${kind} | ${qs.length} | ${n} |`);
}
summary([
  `## AI 답변 ${total}개를 받았어요`, "", "| 종류 | 질문 | AI 답 |", "|---|---|---|", ...rows, "",
  ...(failed.length ? ["### 받지 못한 것", "", ...failed.map((f) => `- ${f}`), ""] : []),
  "아래 Artifacts 의 **genrank-data** 를 누르면 압축 파일로 받습니다.", "", "출처: [GenRank.com](https://www.genrank.com/ko-kr)",
].join("\n"));
if (!total) { log("AI 답을 하나도 받지 못했습니다."); process.exit(1); }
