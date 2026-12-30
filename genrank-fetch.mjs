// GenRank 질문별 AI 답 원문을 받아 genrank-data 폴더에 저장합니다.
// 실행: node genrank-fetch.mjs
// API 키는 환경변수 GENRANK_API_KEY 또는 같은 폴더의 .env.local 에서 읽습니다. 채팅에 키를 붙여 넣지 마세요.
import fs from "node:fs";
import path from "node:path";

const BASE = "https://www.genrank.com/api/v2";
const OUT = "genrank-data";

// 선케어 질문 (GenRank 페이지에서 확인한 것)
const QUESTIONS = [
  "sunscreens-ko",
  "beauty-suncare-best-tone-up",
  "beauty-suncare-best-sun-stick",
];

function readKey() {
  if (process.env.GENRANK_API_KEY) return process.env.GENRANK_API_KEY.trim();
  for (const file of [".env.local", ".env"]) {
    if (!fs.existsSync(file)) continue;
    const line = fs.readFileSync(file, "utf8").split(/\r?\n/).find((l) => l.startsWith("GENRANK_API_KEY="));
    const value = line?.slice("GENRANK_API_KEY=".length).trim().replace(/^["']|["']$/g, "");
    if (value) return value;
  }
  console.error("GENRANK_API_KEY를 찾지 못했습니다. .env.local 에 GENRANK_API_KEY=grk_... 를 넣어 주세요.");
  process.exit(1);
}

const key = readKey();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(pathname) {
  const url = new URL(BASE + pathname);
  url.searchParams.set("language", "ko");
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
    if (res.status === 429 || res.status === 503) {
      const wait = Number(res.headers.get("Retry-After")) || 30;
      if (wait > 120) throw new Error(`${res.status}: 한도를 다 썼습니다. ${wait}초 뒤에 다시 실행해 주세요.`);
      console.log(`  ${res.status}, ${wait}초 기다렸다가 다시 시도합니다.`);
      await sleep(wait * 1000);
      continue;
    }
    const text = await res.text();
    if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 200)}`);
    return { json: JSON.parse(text), stale: res.headers.get("X-GenRank-Stale") };
  }
  throw new Error("세 번 시도했지만 받지 못했습니다.");
}

fs.mkdirSync(OUT, { recursive: true });

// 1) 카테고리 목록: 뷰티 하위 카테고리 키를 찾는 데 씁니다.
try {
  const { json } = await get("/categories");
  fs.writeFileSync(path.join(OUT, "categories.json"), JSON.stringify(json, null, 2));
  console.log("categories.json 저장");
} catch (e) {
  console.log("categories 실패:", e.message);
}

// 2) 질문별 AI 답 원문
for (const slug of QUESTIONS) {
  try {
    const { json, stale } = await get(`/questions/${encodeURIComponent(slug)}/results`);
    fs.writeFileSync(path.join(OUT, `${slug}.json`), JSON.stringify(json, null, 2));
    console.log(`${slug}.json 저장${stale ? ` (캐시: ${stale})` : ""}`);
  } catch (e) {
    console.log(`${slug} 실패:`, e.message);
  }
  await sleep(2500); // 분당 한도를 넘지 않게 천천히
}

console.log(`\n끝. ${OUT} 폴더를 압축해서 채팅에 올려 주세요. (API 키는 파일에 들어가지 않습니다)`);
