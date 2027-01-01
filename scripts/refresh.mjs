// 매주 GenRank 순위만 새로 받아 data/latest.json 을 바꿉니다. .github/workflows/weekly.yml 이 실행합니다.
// 하나라도 잘못되면 파일을 건드리지 않고 멈춥니다. 그러면 사이트는 지난 자료를 그대로 보여줍니다.
import fs from "node:fs";
export const KINDS = ["cream", "serum", "toner", "lip", "base", "eye"];
const J = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
// 지금 쓰는 순위 자료. 파일이 없거나 깨졌으면 null 이고, 그때는 새로 받은 자료로 채웁니다.
const last = () => { try { const x = J("latest"); return x.week && x.ranks ? x : null; } catch { return null; } };
// API 응답 6개에서 우리 제품의 순위와 지난주 순위를 뽑습니다. fresh 는 10위 안에 새로 들어와 아직 비교하지 않은 제품 수입니다.
export function pick(res, tops, ins) {
  const weeks = [...new Set(Object.values(res).map((r) => r.week_start))];
  if (weeks.length !== 1 || !/^\d{4}-\d\d-\d\d$/.test(weeks[0])) throw new Error(`종류마다 측정 주가 다릅니다: ${weeks.join(", ")}`);
  const out = { week: weeks[0], prev: res.cream.previous_week, fresh: 0, ranks: {} };
  for (const k of KINDS) {
    const list = res[k].rankings;
    if (!Array.isArray(list) || list.length < 10) throw new Error(`${k}: 순위가 10개보다 적습니다.`);
    const slug = {};
    for (const t of tops[k]) { const s = ins.kinds[k].products[t.id].slug, r = list.find((x) => x.slug === s); slug[s] = t.id; if (r) out.ranks[t.id] = { rank: r.rank, prev: r.previous_rank ?? null }; }
    // 같은 제품이 두 이름으로 나뉘어 순위를 합친 제품은 이름이 하나 더 있어서, 새 제품 수에서 하나를 뺍니다.
    out.fresh += Math.max(0, list.filter((x) => x.rank <= 10 && !slug[x.slug]).length - tops[k].filter((t) => t.rankLabel).length);
  }
  if (Object.keys(out.ranks).length < 20) throw new Error("우리 제품을 거의 찾지 못했습니다. 응답 모양이 바뀌었을 수 있습니다.");
  return out;
}
async function get(cat, key) {
  const url = `https://www.genrank.com/api/v2/categories/${cat}/rankings?language=ko&limit=20`;
  for (let i = 0; i < 3; i++) {
    let r;
    // 연결이 잠깐 끊기거나 20초 안에 답이 없을 때도 다시 시도합니다.
    try { r = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" }, signal: AbortSignal.timeout(20000) }); } catch (e) { if (i === 2) throw e; await new Promise((ok) => setTimeout(ok, 10000)); continue; }
    if (r.ok) return r.json();
    if (r.status !== 429 && r.status < 500) throw new Error(`서버 응답 ${r.status}`);
    await new Promise((ok) => setTimeout(ok, Math.min(Number(r.headers.get("Retry-After")) || 30, 120) * 1000));
  }
  throw new Error("세 번 시도했지만 받지 못했습니다.");
}
if (process.argv[1]?.endsWith("refresh.mjs")) {
  const key = (process.env.GENRANK_API_KEY || "").trim(), say = (t) => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, t + "\n"); };
  try {
    if (!key) throw new Error("GENRANK_API_KEY 가 비어 있습니다.");
    const res = {}, tops = {};
    for (const k of KINDS) { const d = J(k); tops[k] = d.top; res[k] = await get(d.category, key); await new Promise((ok) => setTimeout(ok, 7000)); }
    const next = pick(res, tops, J("insights")), now = last();
    if (now && next.week <= now.week) say(`새 측정이 아직 없습니다. ${now.week} 주 순위를 그대로 씁니다.`);
    else {
      // 쓰다가 멈춰도 지난 자료가 깨지지 않게, 다른 이름으로 다 쓴 뒤 바꿉니다.
      const to = new URL("../data/latest.json", import.meta.url), tmp = new URL("../data/latest.tmp", import.meta.url); fs.writeFileSync(tmp, JSON.stringify(next, null, 1) + "\n"); fs.renameSync(tmp, to); say(`${next.week} 주 순위로 바꿨습니다. 새로 비교할 제품: ${next.fresh}개`);
    }
  } catch (e) { say(`순위를 바꾸지 못했습니다: ${String(e.message).split(key || "\0").join("***")} ${last() ? "지난 자료를 그대로 씁니다." : "지난 자료도 없습니다. data/latest.json 을 확인해 주세요."}`); process.exit(1); }
}
