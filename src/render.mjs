import { compare, names } from "./compare.mjs";
import { swatch } from "./swatch.mjs";
import { buy, code, STOCK } from "./buy.mjs";
import { illusion, survive } from "./lab.mjs";
import { daisoBy, missed, reach, verify, WHO } from "./found.mjs";

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const won = (n) => Math.round(n).toLocaleString("ko-KR") + "원";
const ymd = (d) => d.split("-").map(Number);
const date = (d) => { const [y, m, dd] = ymd(d); return `${y}년 ${m}월 ${dd}일`; };
const md = (d) => { const [, m, dd] = ymd(d); return `${m}월 ${dd}일`; };
// 받침에 맞춰 조사를 붙입니다. 예: josa("토너", "을", "를") → 토너를
export const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
export const TITLE = "AI 추천템, 다이소에도 있을까?";
export const HERO = "이 화장품, 다이소에도 있을까?";
export const SUB = "AI가 추천한 화장품, 사기 전에 검색해 보세요. 성분과 가격을 다이소 제품과 비교해 드려요.";
export const LEAD = "AI가 추천한 화장품의 성분을 성분표와 맞춰 보고, 같은 성분이 든 다이소 제품을 찾아 드려요. AI가 한 번도 말하지 않은 제품도 있어요.";
const GR = "https://www.genrank.com/ko-kr";
const unit = (p) => p.unit || "ml";
const size = (p) => (p.ml ? `${p.ml}${unit(p)}` : p.size || "");
const price = (p) => (p.price ? won(p.price) : '<span class="unk">가격 미확인</span>');
const ext = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${text}<span class="sr"> (새 창)</span></a>`;
// 데이터를 보여주는 곳마다 그 데이터가 나온 GenRank 화면으로 이어 줍니다.
const grCat = (k, text) => ext(`${GR}/c/${k.category}`, text || `${esc(k.rankName)} 순위`);
const grQ = (slug, text) => ext(`${GR}/q/${slug}`, text);
const quoteOf = (c) => (c.type === "ask" ? c.d.quote : c.t.quotes[0]);
function source(c) { const q = quoteOf(c); return `<p class="src">GenRank ${grCat(c.k, "순위")}${q ? `, ${grQ(q.question, "답변 원문")} <span>(${md(q.week)} 주)</span>` : ` <span>(${md(c.k.week)} 주)</span>`}</p>`; }
const HEART = '<svg class="ht" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/></svg>';
// 찜할 때의 순위도 함께 적어 두고, 나중에 새 순위와 견줍니다.
let NOW = null;
export const useRanks = (now) => { NOW = now; };
const save = (t, k, text = "") => `<button type="button" class="hrt" data-save="${t.id}" data-r="${NOW?.ranks[t.id]?.rank ?? t.rank}" data-w="${NOW?.week ?? k.week}" data-n="${esc(t.name)}" aria-pressed="false" aria-label="${esc(t.name)} 찜하기">${HEART}${text}</button>`;
const memo = (c, x = code(c.d)) => `<button type="button" class="memo" data-n="${esc(c.d.name)}" data-p="${c.d.price ? won(c.d.price) : ""}" data-s="${esc(size(c.d))}" data-t="${esc(c.d.type || c.t.type || c.k.noun)}"${x ? ` data-c="${x.no}"${x.color === undefined ? "" : ` data-w="${esc(x.color)}"`}` : ""}>매장 메모<span class="sr"> ${esc(c.d.name)}</span></button>`;
// 결과를 본 뒤 바로 할 일: 다이소몰에서 보기, 찜하기
function act(c) {
  const { d, t, k } = c, b = buy(d);
  return `<div class="act">${b ? `<a class="buy" href="${esc(b.url)}" target="_blank" rel="noopener">${b.text}<span class="sr"> ${esc(d.name)} (새 창)</span></a>` : ""}${save(t, k)}</div>`;
}
// 배지: 무엇을 근거로 이어 줬는지 말합니다. 초록은 성분표에서 확인한 것만 씁니다.
export const GROUP = { ingredient: "성분 확인", ask: "AI 답변에서 발견", ref: "참고만", none: "짝 못 찾음" };
const LABEL = { ingredient: "함량 미확인", brand: "같은 회사 참고", feature: "특징 참고" };
const OK = '<i class="ck" aria-hidden="true">✓</i>', NO = '<i class="ck no" aria-hidden="true">–</i>';
const rank = (t) => `${t.rankLabel || t.rank}위`;
// 질문에서 "추천해 줘"를 뺀 짧은 글
const qs = (c) => c.k.questions[c.t.ask.question].replace(/ 추천해 줘$/, "");
const count = (n, k) => (n === k ? `${n}개 모두` : `${n}개 중 ${k}개`);

// 이어 준 이유를 한 문장으로 말합니다.
export function reason(c) {
  const { t, j, st, d } = c;
  if (c.type === "ask") return `“${qs(c)}” 답변 ${d.of}개 중 ${d.answers}개에 이 다이소 제품이 나왔어요`;
  if (c.type === "brand") return "같은 회사가 다이소에도 낸 같은 종류예요. 비슷한 제품인지는 확인하지 못했어요";
  if (c.type === "feature") return `AI가 말한 ${josa(c.f.ok.map((x) => x.name).join(", "), "이", "가")} 다이소 제품 설명에도 있어요. 파는 쪽이 쓴 설명이에요`;
  if (c.type === "none") return t.name.includes("(브랜드)") ? "AI가 브랜드 이름만 말해서 비교할 제품을 정할 수 없었어요" : `같은 질문에 AI가 추천한 다이소 ${josa(t.type, "을", "를")} 못 찾았어요`;
  if (st === "yes") return `AI가 말한 ${josa(j.best.same.join(", "), "이", "가")} 두 제품 성분표에 모두 있어요`;
  if (st === "dose") return `같은 성분은 있지만, AI가 이유로 든 ${t.dose}% 함량은 확인할 수 없어요`;
  if (st === "no") return `가장 많이 겹친 다이소 제품도 ${j.real.length}개 중 ${j.best.same.length}개만 같아요`;
  return j.missing.length && !j.real.length ? "AI가 말한 성분이 성분표에 없어 비교하지 못했어요" : `확인된 성분 이유가 ${j.real.length}개뿐이라 비교하지 않았어요`;
}
// 추천 일치도: 이 제품을 가장 많은 AI가 함께 말한 질문을 고릅니다. 다이소 비교 판정에는 쓰지 않습니다.
export const agree = (id, ins) => ins.questions.filter((q) => q.ours[id]).map((q) => ({ q, n: q.ours[id].length, of: q.asked.length, ais: q.ours[id] })).sort((a, b) => b.n - a.n);
const dots = (n, of) => `<span class="dots" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i${i < n ? ' class="on"' : ""}></i>`).join("")}</span>`;
const badge = (c) => `<span class="ty ty-${c.grp}">${c.grp === "ref" ? LABEL[c.type] : GROUP[c.grp]}</span>`;
const byAi = (d, ins) => ins.ais.filter((a) => d.byAi[a]).sort((x, y) => d.byAi[y] - d.byAi[x]);
function score(c) {
  if (c.type !== "ingredient") return ""; // 성분 비교가 아니면 아래 한 문장으로 이유를 씁니다.
  return `<b${c.met ? ' class="good"' : ""}>AI가 말한 성분 ${count(c.j.real.length, c.j.best.same.length)} 있음</b>`;
}
const gapText = (c) => (c.gap === null ? '<span class="unk">가격 차이 계산 불가</span>' : c.gap > 0 ? `<b>${won(c.gap)}</b> 차이` : "가격 차이 없음");

// 목록에서는 문장 대신 짧은 태그로 보여줍니다. 초록은 성분표에서 확인한 성분입니다.
function tags(c, ins) {
  const T = (ok, x) => `<li${ok ? ' class="y"' : ""}>${esc(x)}</li>`;
  // 성분으로 비교하지 않은 제품은 왜 나왔는지 쉬운 문장으로 알려 줍니다.
  if (c.type === "ask") return `<p class="why">“${esc(qs(c))}” 질문에 <b>AI가 ${c.d.answers}번 추천</b>했어요</p>`;
  if (c.type === "brand") return `<p class="why"><b>${esc(josa(c.t.company, "이", "가"))} 다이소에 낸</b> ${c.t.type === "립" ? "립 제품이에요" : josa(esc(c.t.type), "이에요", "예요")}</p>`;
  if (c.type === "feature") return `<p class="why"><b>${esc(josa(c.f.ok.map((x) => x.name).join(", "), "을", "를"))}</b> 다이소 제품도 내세워요</p>`;
  if (c.type === "ingredient") return `<ul class="tg">${c.j.real.map((x) => T(c.j.best.same.includes(x), c.j.best.same.includes(x) ? x : `${x} 없음`)).join("")}</ul>`;
}
const attrs = (c, ins) => { const { t, k, d } = c, ag = agree(t.id, ins)[0], q = [t.name, t.genrankName, t.brand, t.company, d && d.name, t.type, k.noun, ...(t.reasons || []), ...(t.features || []).map((x) => x.name)].filter(Boolean).join(" ").toLowerCase().replace(/\s+/g, ""); return `data-q="${esc(q)}" data-rank="${t.rank}" data-price="${t.price || ""}" data-gap="${c.gap ?? ""}" data-agree="${ag ? ag.n : 0}" data-type="${c.grp}" data-kind="${k.key}"`; };
export function card(c, U, cat, ins) {
  const { t, k, d } = c, ag = agree(t.id, ins)[0], kind = cat ? `${esc(k.tab)} ` : "";
  if (!d) return `<li class="card miss" ${attrs(c, ins)}><a href="${U(t.id)}"><small>${kind}AI 추천 ${rank(t)}</small><b>${esc(t.name)}</b><span>${esc(reason(c))}</span></a></li>`;
  return `<li class="card" ${attrs(c, ins)}>
<div class="hd"><span class="rk">${swatch(k.key)}<span>${kind}AI 추천 <b>${rank(t)}</b></span></span>${badge(c)}</div>
${ag ? `<p class="ag">${dots(ag.n, ag.of)}<span>AI ${ag.of}곳 중 <b>${ag.n}곳</b>이 추천</span></p>` : `<p class="ag">이번 주 답변에는 나오지 않았어요</p>`}
<dl class="two"><div><dt>AI 추천템</dt><dd><span class="nm">${esc(t.name)}</span><span class="pr">${price(t)}</span></dd></div>
<div class="ds"><dt>다이소</dt><dd><span class="nm">${esc(d.name)}</span><span class="pr">${price(d)}</span></dd></div></dl>
<div class="ft"><span class="gp">${gapText(c)}${c.per && c.per[0] < c.per[1] ? `<small>${c.pu}로 따지면 더 싸지 않아요</small>` : ""}</span>${score(c) && `<span class="sc">${score(c)}</span>`}</div>
${tags(c, ins)}
${act(c)}
<div class="lk"><a class="more" href="${U(t.id)}">비교 근거 보기<span class="sr"> ${esc(t.name)}</span></a>${memo(c)}</div>
${source(c)}</li>`;
}

const crumbs = (U, list) => `<nav class="crumb" aria-label="현재 위치">${list.map(([n, p]) => (p === undefined ? `<span>${esc(n)}</span>` : `<a href="${U(p)}">${esc(n)}</a>`)).join('<i aria-hidden="true">›</i>')}</nav>`;
const cats = (kinds, U, now) => `<nav class="cats" aria-label="화장품 종류">${kinds.map((k) => `<a href="${U(k.key)}"${k.key === now ? ' aria-current="page"' : ""}>${swatch(k.key)}<span>${esc(k.tab)}</span></a>`).join("")}</nav>`;
const all = (kinds) => kinds.flatMap((k) => k.top.map((t) => compare(t, k)));
export const tally = (list) => { const n = (g) => list.filter((c) => c.grp === g).length; return { total: list.length, ingredient: n("ingredient"), ask: n("ask"), ref: n("ref"), none: n("none"), brand: list.filter((c) => c.type === "brand").length, feature: list.filter((c) => c.type === "feature").length, dose: list.filter((c) => c.st === "dose").length, few: list.filter((c) => c.st === "few").length, no: list.filter((c) => !c.d && c.type === "ingredient" && c.st === "no").length, onlybrand: list.filter((c) => !c.d && /\(브랜드\)/.test(c.t.name)).length, nomake: list.filter((c) => c.type === "none" && !/\(브랜드\)/.test(c.t.name)).length, found: list.length - n("none") }; };
const period = (ins) => `${date(ins.weeks[0])} 주부터 ${md(ins.weeks.at(-1))} 주까지 ${ins.weeks.length}주`;
const bars = (o, of) => { const mx = Math.max(...Object.values(o)); return `<ul class="bars">${Object.entries(o).sort((x, y) => y[1] - x[1]).map(([w, v]) => `<li><span>${esc(w)}</span><i><b style="width:${(v / mx) * 100}%"></b></i><em>${v}개</em></li>`).join("")}</ul>`; };

const slugOf = (ins, text) => ins.questions.find((q) => q.text === text).slug;
const askList = (ins, n) => `<ul class="rank">${ins.daiso.questions.slice(0, n).map((q) => `<li><span>${grQ(slugOf(ins, q.text), esc(q.text))}</span><small>${q.of}개 중 ${q.n}개</small></li>`).join("")}</ul><p class="src">질문을 누르면 GenRank의 답변 원문이 열려요. <span>(${period(ins)})</span></p>`;
const searchBox = (U, id, live) => `<form class="find" role="search" action="${U("all")}" method="get"${live ? " data-live" : ""}><label class="sr" for="${id}">화장품 이름으로 찾기</label><input id="${id}" name="q" type="search" placeholder="예: 헤라 블랙 쿠션, 레티놀" autocomplete="off" enterkeyhint="search"><button type="submit">찾기</button></form>`;

// 제품 이름, 성분, 종류에 실제로 있는 낱말만 씁니다(테스트에서 확인).
export const KEYWORDS = ["레티놀", "세라마이드", "히알루론산", "쿠션", "마스카라", "틴트"];
const GO = '<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
// 첫 화면 검색 목록은 따로 받아 옵니다(search.json). 늦거나 실패하면 화면에서 알려 줍니다.
export const searchIndex = (kinds, U, now) => all(kinds).map((c) => ({ n: c.t.name, d: c.d ? c.d.name : "", u: U(c.t.id), t: GROUP[c.grp], g: c.gap, id: c.t.id, k: c.k.tab, r: now.ranks[c.t.id]?.rank ?? null, w: now.week, p: c.t.price || 0, dp: c.d ? c.d.price : 0, b: c.d ? buy(c.d) : null }));
// AI마다 다이소가 나온 답변 수를 막대로 보여줍니다.
const aiBars = (ins, F) => { const L = daisoBy(ins, F), mx = L[0].n; return `<ul class="abr">${L.map((x) => `<li><span>${esc(x.ai)}</span><i><b class="r" style="width:${(x.word / mx) * 100}%"></b><b style="width:${(x.silent / mx) * 100}%"></b></i><em>${x.n}개</em></li>`).join("")}</ul><p class="lg"><i class="r"></i>“다이소”라고 말함 <i></i>다이소 제품 이름만 말함</p>`; };
const sumBy = (ins, F) => { const L = daisoBy(ins, F); return { L, n: L.reduce((a, x) => a + x.n, 0) }; };
// AI 분석 화면: 똑같은 질문에 AI마다 다이소를 말했는지 나란히 보여줍니다.
const four = (n, of) => `<span class="dots" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i${i < n ? ' class="on"' : ""}></i>`).join("")}</span>`;
function same(kinds, ins, voices, U, F) {
  const cnt = (slug) => Object.fromEntries(daisoBy(ins, F, slug).map((x) => [x.ai, x.n])), first = cnt(voices.questions[0].slug), none = ins.ais.filter((a) => !first[a]).length;
  const panel = (v, i) => {
    const q = ins.daiso.questions.find((x) => x.slug === v.slug), k = kinds.find((x) => x.key === q.kind), W = ins.weeks.length, N = cnt(v.slug), zero = ins.ais.filter((a) => !N[a]);
    const order = ins.ais.slice().sort((a, b) => N[b] - N[a]);
    const row = (a) => { const n = N[a]; return `<li class="${n ? "" : "off"}"><b>${esc(a)}</b>${four(n, W)}<span>${n}번</span></li>`; };
    const talk = (a) => { const s = v.said[a]; return `<li><b>${esc(a)}</b><p>${s ? `“${esc(s.text)}” <small>${md(s.week)} 주</small>` : `대신 말한 제품: ${q.other[a].map(esc).join(", ")}`}</p></li>`; };
    return `<div class="pn" data-pn="${i}"${i ? " hidden" : ""}><p class="qq">“${esc(q.text)}”</p><p class="sub">이 질문을 ${W}주 동안 ${W}번 물었을 때, 다이소 제품이 나온 답변 수예요.${i && zero.length ? ` ${zero.length}곳은 한 번도 말하지 않았어요.` : ""}</p><ul class="say">${order.map(row).join("")}</ul><details><summary>AI가 한 말 보기</summary><ul class="talk">${order.map(talk).join("")}</ul></details><p class="src">GenRank 출처: ${grQ(q.slug, "이 질문의 답변 원문")} <span>(${ins.weeks.map(md)[0]} 주~${md(q.week)} 주)</span></p><a class="btn" href="${U(k.key)}">다이소 ${esc(k.tab)} 제품 비교 보기</a></div>`;
  };
  return `<section class="same"><h2>${esc(voices.questions[0].tab)}를 물어도, AI ${none}곳은 다이소 제품을 말하지 않았어요</h2><p class="sub">질문을 고르면 AI ${ins.ais.length}곳의 답을 나란히 볼 수 있어요.</p><div class="qt" role="group" aria-label="질문 고르기">${voices.questions.map((v, i) => `<button type="button" data-qt="${i}" aria-pressed="${!i}">${esc(v.tab)}</button>`).join("")}</div><div class="box">${voices.questions.map(panel).join("")}</div></section>`;
}
// 지난주와 순위가 달라진 제품. 다이소 짝이 있는 것만, 순위 두 개를 합친 제품은 빼고 보여줍니다.
// 순위는 매주 자동으로 받는 data/latest.json 에서 읽습니다.
export const movers = (kinds, now) => all(kinds).filter((c) => !c.t.rankLabel && now.ranks[c.t.id]?.prev).map((c) => { const { rank, prev } = now.ranks[c.t.id]; return { c, rank, prev, up: prev - rank }; }).filter((x) => x.up && x.c.d).sort((a, b) => Math.abs(b.up) - Math.abs(a.up) || a.rank - b.rank);

// 화장품 뒷면 성분표 모양. AI가 말한 성분이 있으면 형광펜, 없으면 줄을 긋습니다. 있는 것과 없는 것이 함께 나오는 제품을 예로 씁니다.
const labelOf = (v) => v.rows.filter((y) => y.no.length && y.ok.length && !y.t.partial).sort((a, b) => b.ok.length + b.no.length - a.ok.length - a.no.length)[0];
function label(v, U) {
  const x = labelOf(v), { t, k } = x, hit = (i) => x.ok.some((y) => new RegExp(k.match[y]).test(i));
  // 길어서 앞의 몇 개와 칠한 성분 둘레만 보여주고, 줄인 개수를 적습니다.
  const keep = t.ingredients.map((_, i) => i < 5 || [-1, 0, 1].some((n) => t.ingredients[i + n] && hit(t.ingredients[i + n]))), show = [];
  t.ingredients.forEach((y, i) => { if (keep[i]) show.push(y); else if (typeof show.at(-1) === "number") show[show.length - 1]++; else show.push(1); });
  return `<div class="lab"><div class="lh"><b>전성분</b><a href="${U(t.id)}">${esc(t.name)}</a></div><p class="ltx">${show.map((i) => (typeof i === "number" ? `<span>… ${i}개 줄임 …</span>` : hit(i) ? `<mark>${esc(i)}</mark>` : esc(i))).join(", ").replace(/, (<span>.*?<\/span>), /g, " $1 ").replace(/, (<span>[^<]*<\/span>)$/, " $1")}</p><p class="lx"><span>AI는 말했지만 여기 없는 성분</span> ${x.no.map((y) => `<s>${esc(y)}</s>`).join(" ")}</p><dl><div><dt>AI가 말한 성분</dt><dd>${v.all}</dd></div><div><dt>성분표에 있음</dt><dd class="g">${v.ok}</dd></div><div><dt>찾지 못함</dt><dd class="c">${v.no}</dd></div></dl><p class="lf"><mark>칠한 곳</mark>은 AI가 말한 성분이에요. 숫자는 제품 ${v.rows.length}개를 합한 거예요.</p></div>`;
}
// 위 성분표에서 줄을 그은 성분을 AI가 말한 답변
const checkSrc = (kinds) => { const x = labelOf(verify(kinds)), [, q, w] = WHO[`${x.t.id} ${x.no[0]}`]; return `<p class="src">GenRank ${grQ(q, "답변 원문")} <span>(${md(w)} 주)</span></p>`; };
// 비율 막대 두 줄: 다이소 제품과 다른 제품을 같은 기준으로 견줍니다.
const pct = (a, n) => Math.round((a / n) * 100);
const line = (name, a, n, cls) => `<div class="ln"><p><span>${name}</span><em><b>${pct(a, n)}%</b> ${n.toLocaleString("ko-KR")}개 중 ${a.toLocaleString("ko-KR")}개</em></p><i><b${cls} style="width:${pct(a, n)}%"></b></i></div>`;
const duo = (title, k, F) => { const d = F.talk.daiso, o = F.talk.other; return `<div class="duo"><h3>${title}</h3>${line("다이소 제품", d[k], d.n, ' class="r"')}${line("다른 제품", o[k], o.n, "")}</div>`; };
const talk = (F) => duo("가격을 말한 설명", "price", F) + duo("성분을 말한 설명", "ing", F);
const tri = (v) => `<div class="tri"><div class="bar" aria-hidden="true"><i style="flex:${v.ok}"></i><i class="n" style="flex:${v.no}"></i></div><dl><div><dt>성분표에 있음</dt><dd class="g">${v.ok}개</dd></div><div class="in"><dt>이 중 함량은 확인할 수 없음</dt><dd>${v.unknown}개</dd></div><div><dt>성분표에서 찾지 못함</dt><dd>${v.no}개</dd></div></dl></div>`;
const skinSrc = (kinds, ins) => `<p class="src">GenRank 출처: ${kinds.filter((k) => k.mode !== "company").map((k) => grCat(k, esc(k.tab))).join(", ")} 답변 <span>(${md(ins.weeks[0])} 주~${md(ins.weeks.at(-1))} 주)</span></p>`;

// AI 6곳이 모두 말한 것이 제품인지 브랜드 이름뿐인지 나눕니다. 브랜드만 같은 것은 같은 제품으로 세지 않습니다.
export const agreeAll = (ins) => { const l = ins.questions.filter((q) => q.top[0].ais.length === q.asked.length), brand = l.filter((q) => q.top.filter((x) => x.ais.length === q.asked.length).every((x) => /\(브랜드\)/.test(x.name))); return { product: l.length - brand.length, brand: brand.length }; };
// 첫 화면의 AI 비교: 이 서비스의 중심인 "같은 질문, AI마다 다른 추천"을 숫자 두 개로 보여줍니다.
// 분석실에서 나온 사실 네 가지를 한 문장씩. 첫 화면과 분석 화면이 같은 값을 씁니다.
const pc = (a, n) => Math.round((a / n) * 100), x1 = (v) => v.toFixed(v < 1.05 ? 2 : 1);
export function labFacts(kinds, ins, F, T) {
  const list = all(kinds), I = illusion(list), S = survive(list), rv = T.slice().sort((a, b) => b.review - a.review), hi = rv[0], lo = rv.at(-1), gap = I.kinds.slice().sort((a, b) => b.tag / b.real - a.tag / a.real)[0], ms = missed(kinds, F).length;
  return { I, S, hi, lo, gap, ms, rows: [
    ["taste", "AI 추천 취향 지도", `후기나 순위를 말한 답변이 ${hi.ai}는 ${pc(hi.review, hi.answers)}%, ${lo.ai}은 ${pc(lo.review, lo.answers)}%였어요`],
    ["survive", "다이소 생존율", `스킨케어 ${S.skin.n}개 중 ${S.skin.ok}개는 성분 기준을, 색조 ${S.make.n}개 중 ${S.make.ok}개는 AI 추천 기준을 넘었어요`],
    ["illusion", "가격 착시", `${gap.k.tab} 메이크업은 ${x1(gap.tag)}배 차이로 보이지만, 같은 양으로는 ${x1(gap.real)}배예요`],
    ["miss", "AI가 놓친 다이소 제품", `성분 기준은 넘었는데 답변 ${F.answers}개에 없던 제품이 ${ms}개예요`],
  ] };
}
const labRows = (kinds, ins, U, F, T) => `<section><h2>AI 추천 분석실</h2><p class="sub">AI 6곳의 추천 답변 ${F.answers}개에서 찾은 사실이에요.</p><ul class="labs">${labFacts(kinds, ins, F, T).rows.map(([id, t, x]) => `<li><a href="${U("ai")}" data-at="${id}"><span><small>${t}</small><b>${esc(x)}</b></span>${GO}</a></li>`).join("")}</ul></section>`;
function aiHome(kinds, ins, U, F, DA, T) {
  const R = reach(ins, F, DA), top = R.ais[0], gpt = R.ais.find((x) => x.ai === "ChatGPT"), solo = R.only.filter((x) => R.by[x].has(top.ai)).length;
  // 실제 사례: 다이소 제품이 나온 질문 중 말한 AI가 가장 많은 질문. 가장 최근 주에 AI마다 먼저 말한 제품을 나란히 놓습니다.
  const own = new Set(kinds.flatMap((k) => [...(k.daiso || []), ...k.top.flatMap((t) => [t.ask, t.same, t.feat].filter(Boolean))].map((x) => x.name))), q = ins.daiso.questions.find((x) => x.slug === "beauty-lip-transactional-general");
  const rows = R.ais.map(({ ai }) => ({ ai, name: q.other[ai][0] })).sort((a, b) => own.has(b.name) - own.has(a.name));
  return `<section class="aih"><h2>AI 한 곳에만 물으면<br>다이소 제품을 놓치기 쉬워요</h2><p class="sub">다이소 제품이 나온 질문 ${R.of}개 중 ${solo}개는 ${esc(top.ai)}만 말했어요. ChatGPT가 말한 질문은 ${gpt.n}개예요.</p><div class="box"><h3>“${esc(q.text)}”</h3><p class="lim lt0">같은 질문에 AI마다 먼저 말한 제품 (${md(q.week)} 주)</p><ul class="eachai">${rows.map((x) => `<li${own.has(x.name) ? ' class="ds"' : ""}><span>${esc(x.ai)}</span><b>${esc(x.name)}${own.has(x.name) ? "<small>다이소</small>" : ""}</b></li>`).join("")}</ul><p class="src">GenRank ${grQ(q.slug, "이 질문의 답변 원문")}</p></div></section>
${labRows(kinds, ins, U, F, T)}`;
}
// 이번 주 달라진 것: 순위는 매주 자동으로 받고, 답변 수는 답변까지 받은 주에만 보여줍니다.
function weekly(kinds, ins, now, U, F) {
  const mv = movers(kinds, now), R = all(kinds).filter((c) => !c.t.rankLabel && now.ranks[c.t.id]?.prev).map((c) => ({ c, ...now.ranks[c.t.id] })), up = R.filter((x) => x.rank < x.prev).length, dn = R.filter((x) => x.rank > x.prev).length;
  const rest = R.filter((x) => x.rank !== x.prev && !mv.slice(0, 3).some((y) => y.c === x.c)).map((x) => ({ ...x, up: x.prev - x.rank })).sort((a, b) => Math.abs(b.up) - Math.abs(a.up)), cur = now.week === ins.weeks.at(-1) ? ins.weeks.slice(-2) : null;
  const row = (x) => { const w = cur && ins.kinds[x.c.k.key].products[x.c.t.id].weeks, fresh = x.prev > 10 && x.rank <= 10; return `<li><a href="${U(x.c.t.id)}"><span><b>${esc(x.c.t.name)}</b><small>${esc(x.c.k.tab)}${fresh ? ", <strong>새로 10위 안</strong>" : ""}${w ? `, 나온 답변 ${w[cur[0]] || 0}개 → ${w[cur[1]] || 0}개` : ""}</small></span><em class="${x.up > 0 ? "up" : "dn"}">${x.prev}위 → ${x.rank}위<span class="sr"> ${x.up > 0 ? "오름" : "내림"}</span></em></a></li>`; };
  return `<section><h2>이번 주 달라진 AI 추천</h2><p class="sub">${md(now.week)} 주까지 반영했어요. 새 순위가 나오면 매주 바뀌어요.</p><p class="tot"><span>오름 <b>${up}</b></span><span>내림 <b>${dn}</b></span><span>그대로 <b>${R.length - up - dn}</b></span></p>${mv.length ? `<ul class="mvs">${mv.slice(0, 3).map(row).join("")}</ul>` : `<p>지난주와 순위가 같아요.</p>`}${rest.length ? `<details class="how"><summary>나머지 ${rest.length}개 보기</summary><ul class="mvs">${rest.map(row).join("")}</ul></details>` : ""}${now.fresh ? `<p class="lim">새로 10위 안에 들어왔지만 아직 다이소와 비교하지 않은 제품이 ${now.fresh}개 있어요.</p>` : ""}<p class="src">GenRank ${[...new Set(mv.slice(0, 3).map((x) => x.c.k))].map((k) => grCat(k, `${esc(k.tab)} 순위`)).join(", ") || ext(GR, "순위")} <span>(${md(now.week)} 주)</span></p></section>`;
}
// 첫 화면 맨 위의 대표 비교: 성분이 모두 맞는 제품 중 AI 추천 순위가 가장 높고, 겹친 성분이 가장 많은 것을 고릅니다.
export const lead = (list) => list.filter((c) => c.grp === "ingredient" && c.j.best.same.length === c.j.real.length && c.gap > 0 && c.per?.[0] > c.per?.[1]).sort((a, b) => a.t.rank - b.t.rank || b.j.real.length - a.j.real.length)[0];
const example = (c, U) => `<a class="eg" href="${U(c.t.id)}"><span class="eh"><b>이렇게 비교해요</b>${badge(c)}</span><span class="ev"><span><small>AI 추천 ${esc(c.k.tab)} ${rank(c.t)}</small><b>${esc(c.t.name)}</b><em>${won(c.t.price)}</em></span><span class="ds"><small>다이소</small><b>${esc(c.d.name)}</b><em>${won(c.d.price)}</em></span></span><span class="er"><strong>${won(c.gap)} 차이</strong><span>AI가 말한 성분 ${count(c.j.real.length, c.j.best.same.length)} 있음</span></span><span class="tg">${c.j.best.same.map((x) => `<i class="y">${esc(x)}</i>`).join("")}</span><span class="eo">비교 자세히 보기${GO}</span></a>`;
// 비교 유형 세 가지. 누르면 그 유형만 모아 봅니다.
const types = (n, U) => `<section class="tys"><h2>비교 결과는 세 가지예요</h2><ul>${[["ingredient", "AI가 말한 성분이 다이소 제품에도 있음"], ["ask", "같은 질문에 AI가 다이소 제품도 추천함"], ["ref", `같은 회사 ${n.brand}개, 특징이 비슷함 ${n.feature}개, 함량을 모름 ${n.dose}개`]].map(([g, x]) => `<li><a href="${U("all")}" data-tf="${g}"><span class="ty ty-${g}">${GROUP[g]}</span><span>${x}</span><b>${n[g]}개</b>${GO}</a></li>`).join("")}</ul><p class="lim">성분이 같아도 효과까지 같다는 뜻은 아니에요.</p><details class="how"><summary>${n.total}개 중 못 찾은 ${n.none}개의 이유</summary><ul class="un"><li>AI가 말한 성분이 1개 이하라 비교하지 않음: ${n.few}개</li><li>성분이 충분히 겹치는 다이소 제품이 없음: ${n.no}개</li><li>색조에서 AI가 추천한 다이소 제품이 없음: ${n.nomake}개</li><li>AI가 제품이 아니라 브랜드 이름만 말함: ${n.onlybrand}개</li></ul></details></section>`;
const mini = (c, U) => `<li><a href="${U(c.t.id)}"><span><b>${esc(c.d.name)}</b><small>${esc(c.t.name)} 대신, 성분 ${count(c.j.real.length, c.j.best.same.length)} 있음</small></span><em>${won(c.d.price)}</em></a></li>`;

export function home(kinds, ins, U, voices, now, F, DA, T) {
  const list = all(kinds), n = tally(list), v = verify(kinds), eg = lead(list);
  return `<section class="hero"><h1>${HERO.replace(", ", ",<br>")}</h1><p>${SUB}</p>${searchBox(U, "q-home", true)}<div class="sug" aria-live="polite" hidden></div>${cats(kinds, U)}<a class="mine" href="${U("saved")}" hidden></a>${example(eg, U)}${source(eg)}</section>
${types(n, U)}
${aiHome(kinds, ins, U, F, DA, T)}
${weekly(kinds, ins, now, U, F)}
<section class="fd"><h2>AI가 말한 성분 ${v.all}개 중<br>${v.ok}개는 진짜 들어 있었어요</h2><div class="lw">${label(v, U)}<a class="btn lt" href="${U("check")}">찾지 못한 성분 ${v.no}개 보기</a></div>
${checkSrc(kinds)}</section>
<section class="pick"><h2>스킨케어 <small>같은 성분 찾기</small></h2><ul class="big3">${kinds.filter((k) => k.mode !== "company").map((k) => { const m = tally(k.top.map((t) => compare(t, k))); return `<li><a href="${U(k.key)}">${swatch(k.key)}<span><b>${esc(k.tab)}</b><small>${m.total}개 중 <em>${m.ingredient}개</em>는 다이소에도 같은 성분</small></span>${GO}</a></li>`; }).join("")}</ul>
<h2>메이크업 <small>AI가 추천한 다이소 제품</small></h2><ul class="sm3">${kinds.filter((k) => k.mode === "company").map((k) => `<li><a href="${U(k.key)}">${swatch(k.key)}<b>${esc(k.tab)}</b><small>${k.top.length}개</small></a></li>`).join("")}</ul><p class="src">GenRank 순위: ${kinds.map((k) => grCat(k, esc(k.tab))).join(", ")} <span>(${md(kinds[0].week)} 주)</span></p></section>`;
}

// 성분 확인: AI가 말한 성분이 실제 성분표에 있는지 제품마다 보여줍니다.
export function checkPage(kinds, ins, U) {
  const v = verify(kinds), bad = v.rows.filter((x) => x.no.length), dose = v.rows.filter((x) => x.dose);
  const row = (x) => `<tr><th><a href="${U(x.t.id)}">${esc(x.t.name)}</a></th><td>${[...x.ok.map((y) => `<span class="y">${esc(y)}</span>`), ...x.no.map((y) => `<span>${esc(y)} 없음</span>`)].join("") || "성분을 말하지 않음"}</td></tr>`;
  return `<section class="page">${crumbs(U, [["처음", ""], ["성분 확인"]])}<h1>AI가 말한 성분, 진짜 들어 있을까?</h1><p class="sub">스킨케어 ${v.rows.length}개를 추천하면서 AI가 말한 성분 ${v.all}개를 성분표와 맞춰 봤어요.</p><div class="box">${tri(v)}</div>${skinSrc(kinds, ins)}</section>
<section><h2>성분표에서 찾지 못한 성분 ${v.no}개</h2><p class="sub">확인한 성분표 기준이에요. 리뉴얼로 성분이 달라졌을 수 있어요.</p><ul class="bad">${bad.flatMap((x) => x.no.map((y) => { const [ai, q, w] = WHO[`${x.t.id} ${y}`]; return `<li><b>${esc(y)}</b><p><a href="${U(x.t.id)}">${esc(x.t.name)}</a></p><small>${esc(ai)}가 말했어요. ${grQ(q, "답변 원문")} <span>(${md(w)} 주)</span>, ${ext(x.t.ingredientSource, "확인한 성분표")}</small></li>`; })).join("")}</ul></section>
<section><h2>들어 있지만 함량은 확인할 수 없는 성분 ${v.unknown}개</h2><p>${dose.map((x) => `${esc(x.t.name)}의 비타민C ${esc(String(x.dose))}%`).join(", ")}. 비타민C가 든 것은 확인해서 ${v.ok}개에 넣었어요. AI가 말한 함량은 성분표에 나오지 않아 확인하지 못했어요.</p></section>
<section><h2>제품마다 보기</h2>${kinds.filter((k) => k.mode !== "company").map((k) => `<details><summary>${esc(k.tab)} ${k.top.length}개</summary><table class="chk"><tbody>${v.rows.filter((x) => x.k === k).map(row).join("")}</tbody></table></details>`).join("")}<p class="src">AI가 말한 성분은 Claude로 답변을 읽어 골랐고, 있는지 없는지는 코드로 맞춰 봤어요. 색조 ${all(kinds).filter((c) => c.k.mode === "company").length}개는 성분표를 비교하지 않았어요.</p></section>`;
}

// AI가 놓친 다이소 제품
export function missedPage(kinds, ins, U, F) {
  const ms = missed(kinds, F), said = Object.entries(F.said).filter((x) => x[1]);
  return `<section class="page">${crumbs(U, [["처음", ""], ["AI가 말하지 않은 제품"]])}<h1>성분은 맞는데 AI가 말하지 않은 다이소 제품</h1><p class="sub">성분을 확인한 다이소 제품 ${Object.keys(F.said).length}개를 AI 답변 ${F.answers}개에서 찾아봤어요. ${ms.length}개는 한 번도 나오지 않았어요. AI가 추천 이유로 든 성분이 2개 이상, 절반 이상 들어 있는 제품이에요.</p><p class="lim">성분이 있는지만 비교했어요. 함량, 배합, 효과가 같다는 뜻은 아니에요.</p><ul class="cards">${ms.map((x) => card(x[0], U, true, ins)).join("")}</ul></section>
<section><h2>AI 답변에 나온 제품 ${said.length}개</h2><ul class="rank">${said.sort((a, b) => b[1] - a[1]).map(([n, c]) => `<li><span>${esc(n)}</span><small>${c}번</small></li>`).join("")}</ul><p class="lim">성분에디터 머루포도는 답변에 나온 이름이 “비타C 미백 앰플”이라 다이소의 “비타씨 세럼”과 같은 제품인지 확인하지 못했어요. 그래서 “나오지 않은 제품”에서 뺐어요.</p><p class="src">${kinds.filter((k) => k.mode !== "company").map((k) => grCat(k, `${esc(k.tab)} 순위`)).join(", ")} <span>(${md(kinds[0].week)} 주)</span></p></section>`;
}
// 찜한 제품: 이 휴대폰에만 저장하고, 화면은 client.js가 채웁니다.
export const saved = (U) => `<section class="page">${crumbs(U, [["처음", ""], ["찜"]])}<h1>찜한 제품</h1><p class="sub">로그인 없이 지금 쓰는 브라우저에만 저장돼요. 방문 기록을 지우면 함께 사라질 수 있어요.</p><p class="cnt" data-sv-msg role="status">찜한 제품을 불러오는 중이에요…</p><ul class="svs" data-sv></ul><a class="btn wide" href="${U("all")}">다른 제품 둘러보기</a></section>`;

const SORT = `<label class="sort">정렬<select><option value="rank">AI 추천 순위순</option><option value="price">AI 추천템 가격 낮은 순</option><option value="gap">가격 차이 큰 순</option><option value="agree">AI 의견이 모인 순</option></select></label>`;
// 비교 유형을 고르면 버튼 바로 아래에서 그 뜻을 알려 줍니다.
const MEANING = {
  ingredient: ["AI가 추천하면서 말한 성분이 <b>다이소 제품 성분표에도 있는</b> 제품이에요. 2개 이상, 절반 이상 겹친 것만 모았어요.", "성분의 양과 효과까지 같다는 뜻은 아니에요."],
  ask: ["AI에게 같은 질문을 했을 때 <b>다이소 제품도 함께 추천받은</b> 경우예요. 답변에 2번 이상 나온 것만 모았어요. 색과 사용감이 중요한 메이크업에 써요.", "두 제품이 비슷한지는 확인하지 못했어요."],
  ref: ["딱 맞다고 하기에는 <b>근거가 약한</b> 제품이에요. 같은 회사가 만들었거나, AI가 말한 특징이 비슷하거나, 성분은 같지만 양을 알 수 없는 경우예요.", "이 제품으로 바꿔도 된다는 뜻은 아니에요."],
};
const meaning = (gs) => gs.map((g) => `<div class="mean" data-mean="${g}" role="status" hidden><p>${MEANING[g][0]}</p><p class="lim">${MEANING[g][1]}</p></div>`).join("");
// 짝을 찾은 제품만 카드로 보여주고, 못 찾은 제품은 접어 둡니다. 해당 제품이 없는 필터는 만들지 않습니다.
function listing(list, U, withCat, ins, tools = "") {
  const yes = list.filter((c) => c.d), miss = list.filter((c) => !c.d), n = tally(list), gs = ["ingredient", "ask", "ref"].filter((g) => n[g]), chip = (v, name, x) => `<button type="button" data-f="${v}" aria-pressed="${v === "all"}">${name} <span>${x}</span></button>`;
  return `<div data-list>${tools}<div class="tools">${gs.length > 1 ? `<div class="chips" role="group" aria-label="이어 준 근거로 거르기">${chip("all", "전체", yes.length)}${gs.map((g) => chip(g, GROUP[g], n[g])).join("")}</div>${meaning(gs)}` : ""}${SORT}</div>
<p class="cnt" aria-live="polite">${yes.length}개</p><ul class="cards">${yes.map((c) => card(c, U, withCat, ins)).join("")}</ul>
${miss.length ? `<details class="nofind"><summary>짝을 못 찾은 제품 <span>${miss.length}</span>개</summary><ul class="cards">${miss.map((c) => card(c, U, withCat, ins)).join("")}</ul></details>` : ""}
<div class="empty" hidden><b>맞는 제품이 없어요</b><p>지금은 GenRank 순위에 오른 제품만 비교하고 있어요. 다른 이름으로 찾거나 조건을 풀어 보세요.</p><button type="button" class="btn" data-reset>조건 지우기</button></div></div>`;
}

export function everything(kinds, ins, U) {
  const list = all(kinds).sort((a, b) => a.t.rank - b.t.rank), n = tally(list);
  return `<section class="page">${crumbs(U, [["처음", ""], ["전체"]])}<h1>다이소와 비교한 화장품</h1><p class="sub">${n.total}개 중 ${n.found}개는 비교할 다이소 제품을 찾았고, ${n.none}개는 못 찾았어요.</p>${listing(list, U, true, ins, searchBox(U, "q-all") + `<ul class="kw" aria-label="성분과 종류로 바로 찾기">${KEYWORDS.map((w) => `<li><button type="button" data-k="${w}">${w}</button></li>`).join("")}</ul>`)}</section>`;
}

export function category(k, kinds, ins, U) {
  const list = k.top.map((t) => compare(t, k)), n = tally(list), co = k.mode === "company";
  return `<section class="page">${crumbs(U, [["처음", ""], [k.tab]])}<h1>AI가 추천한 ${esc(k.noun)}, 다이소와 비교</h1><p class="sub">${co ? `${n.total}개 중 ${n.ask}개는 같은 질문에 AI가 다이소 제품도 추천했어요.` : `${n.total}개 중 ${n.ingredient}개는 AI가 말한 성분이 다이소 제품에도 있어요. 효과가 같다는 뜻은 아니에요.`}</p><p class="src">GenRank 출처: ${grCat(k)} <span>(${md(k.week)} 주)</span></p>${cats(kinds, U, k.key)}${listing(list, U, false, ins)}</section>
${k.direct.length ? `<section><h2>AI가 다이소 제품을 직접 말한 답변</h2><p class="sub">AI가 답변에서 이름을 말한 제품이에요. 성분이나 효과를 확인한 것은 아니에요.</p><ul class="rows">${k.direct.map((d) => `<li><div><b>${esc(d.name)}</b><span class="pr">${won(d.price)}</span></div><small>AI 답변 ${k.answers}개 중 ${d.answers}개. ${ext(`${GR}/q/${d.quote.question}`, `${esc(d.quote.ai)} 답변 원문`)} (${md(d.quote.week)} 주)</small></li>`).join("")}</ul></section>` : ""}
<section><h2>이렇게 비교했어요</h2>${co ? `<p>색과 사용감이 중요한 제품이라 성분 대신 AI 답변으로 비교했어요. AI 추천템이 가장 많이 나온 질문을 고르고, 같은 질문에 다이소 제품이 답변 2개 이상 나왔는지 셌어요.</p><details><summary>자세한 기준</summary><p>없으면 같은 회사가 다이소에도 같은 종류를 냈는지, 그다음 AI가 말한 특징이 다이소 제품 설명에도 있는지 보고 “${GROUP.ref}”으로 표시했어요. ${k.group}는 같은 아모레퍼시픽 그룹이지만 다른 브랜드라서 같은 회사로 세지 않았어요.</p></details>` : `<p>AI가 그 제품을 두고 말한 성분이 다이소 제품 하나에 2개 이상, 그리고 절반 이상 있으면 “${GROUP.ingredient}”이에요.</p><details><summary>자세한 기준</summary><p>AI가 말했어도 실제 성분표에 없는 성분은 뺐어요. “촉촉해요” 같은 사용감과 거의 모든 제품에 든 글리세린도 뺐어요.${k.top.some((t) => t.unit === "매") ? " 토너는 토너끼리, 패드는 패드끼리 비교했어요." : ""} 다이소 제품은 ${k.daiso.length}개를 확인했고, 전부 본 것은 아니에요.</p></details>`}<small>AI 답변 ${k.answers}개, 질문 ${k.asked}개. 순위 출처: ${ext(`${GR}/c/${k.category}`, `GenRank.com ${esc(k.rankName)}`)}</small></section>`;
}

// 상세: 성분표 두 장을 나란히 놓고, AI가 말한 성분을 같은 줄에 맞춥니다. 있으면 형광펜, 없으면 줄을 긋습니다.
function sheet(who, x, k, rows, cls = "") {
  const li = ({ r, ok }) => { const n = ok ? names(x, k.match[r]) : []; return ok ? `<li><small>${esc(r)}</small><mark>${esc(n[0])}</mark>${n.length > 1 ? `<i>+${n.length - 1}<span class="sr">개 더 있음</span></i>` : ""}</li>` : `<li><small>여기 없음</small><s>${esc(r)}</s></li>`; }, on = rows.filter((y) => y.ok).length;
  return `<div class="lab ${cls}"><div class="lh"><b>전성분</b><span>${x.ingredients.length}개</span></div><p class="ln2"><small>${who}</small>${esc(x.name)}</p><ul>${rows.map(li).join("")}</ul><p class="lc">AI가 말한 성분 <b>${rows.length}개 중 ${on}개</b></p></div>`;
}
const step = (n, title, body, cls = "") => `<section class="step ${cls}"><h2><span>${n}</span>${title}</h2>${body}</section>`;
const fold = (title, body) => `<details><summary>${title}</summary><div>${body}</div></details>`;
// 상세: 결과 → 이어 준 이유 → AI가 한 말 → 확인하지 못한 것. 더 볼 내용은 접어 둡니다.
export function detail(t, k, ins, U) {
  const c = compare(t, k), { d, j, st, type } = c, p = ins.kinds[k.key].products[t.id], ag = agree(t.id, ins), N = unit(t) === "매" ? "패드" : k.noun, co = !!c.f;
  const real = j && j.real.length, same = j && j.best.same.length;
  const head = type === "ingredient" ? { yes: real === same ? `AI가 말한 성분 ${real}개가 다이소 제품에도 모두 있어요` : `AI가 말한 성분 ${real}개 중 ${same}개가 다이소 제품에도 있어요`, dose: `같은 성분은 있지만 ${t.dose}% 함량은 확인할 수 없어요`, no: `성분이 충분히 겹치는 다이소 ${josa(N, "을", "를")} 못 찾았어요`, few: "비교할 성분이 부족해 비교하지 않았어요", none: "성분표를 못 찾아 비교하지 않았어요" }[st]
    : { ask: "같은 질문에 AI가 다이소 제품도 추천했어요", brand: `같은 회사가 다이소에도 ${josa(t.type || "", "을", "를")} 냈어요`, feature: `AI가 말한 특징 ${c.f.all.length}개 중 ${c.f.ok.length}개가 다이소 제품 설명에 있어요`, none: `비교할 다이소 ${josa(t.type || "", "을", "를")} 못 찾았어요` }[type];
  const mean = { ingredient: "같은 성분이 들어 있다는 뜻이지, 효과가 같다는 뜻은 아니에요.", ask: "AI가 추천했다는 뜻이지, 품질이 비슷하다고 확인한 것은 아니에요.", brand: "회사가 같다는 뜻이지, 비슷한 제품이라는 뜻은 아니에요.", feature: "제품 설명은 파는 쪽이 쓴 글이라, 써 본 결과와 다를 수 있어요." }[type];
  const box = (who, x, note, per) => `<div class="${who === "다이소" ? "ds" : ""}"><span class="who">${who}</span><b class="nm">${esc(x.name)}</b><span class="pr">${price(x)}</span><small>${[size(x), note].filter(Boolean).map(esc).join(", ")}${per ? `${size(x) || note ? "<br>" : ""}${c.pu}에 ${won(per)}` : ""}</small>${x.url ? ext(x.url, "제품 정보") : ""}</div>`;
  const s1 = d ? `<div class="ty-row">${badge(c)}</div><div class="vs">${box(`AI 추천 ${rank(t)}`, t, t.price ? t.priceNote : "", c.per && c.per[0])}${box("다이소", d, "", c.per && c.per[1])}</div>${c.gap === null ? `<p>${esc(t.name)} 가격을 확인하지 못해 차이를 계산하지 않았어요.</p>` : `<p class="big">${c.gap > 0 ? `${won(c.gap)} 차이` : "가격 차이 없음"}</p>`}${c.per && c.per[0] < c.per[1] ? `<p>${c.pu}로 따지면 다이소 제품이 더 싸지 않아요.</p>` : !c.per && c.gap !== null ? (size(t) && size(d) ? `<p>용량이 달라요 (${esc(size(t))}, ${esc(size(d))}).</p>` : "<p>다이소 제품의 용량은 확인하지 못했어요.</p>") : ""}${act(c)}<div class="lk">${memo(c)}</div><p class="sub">${mean}</p>${source(c)}`
    : `<p>${esc(reason(c))}.</p><p class="sub">AI 추천 ${rank(t)}, ${t.price ? `${won(t.price)}${size(t) ? ` (${esc(size(t))})` : ""}` : "가격 미확인"}.${t.url ? ` ${ext(t.url, "제품 정보")}` : ""}</p>${source(c)}${t.near ? `<p>${esc(t.near)}</p>` : ""}`;
  const quote = (x) => `<blockquote><p>“${esc(x.text)}”</p><footer>${esc(x.ai)}, ${date(x.week)} 주<br>질문: ${esc(k.questions[x.question])}<br>${ext(`${GR}/q/${x.question}`, "GenRank에서 원문 보기")}</footer></blockquote>`;
  const aiList = (f, txt) => `<ul class="ais">${ins.ais.map((x) => { const y = f(x); return `<li class="${y ? "" : "off"}">${esc(x)}<b>${txt(y)}</b></li>`; }).join("")}</ul>`;
  const b = j && j.best, full = (x, o) => x.ingredients.map((i) => (o.includes(i) ? `<mark>${esc(i)}</mark>` : esc(i))).join(", ");
  let s2 = "";
  if (!co) {
    const judged = !["few", "none"].includes(st);
    const pair = judged && d && !t.partial, tb = (x) => (pair ? "" : x);
    s2 = `${pair ? `<div class="two-lab">${sheet("AI 추천템", t, k, j.real.map((y) => ({ r: y, ok: true })))}${sheet("다이소", b, k, j.real.map((y) => ({ r: y, ok: b.same.includes(y) })), "ds")}</div><p class="sub sm2"><mark>칠한 곳</mark>이 AI가 말한 성분의 성분표 표기예요.${j.missing.length ? ` AI가 말한 ${j.missing.map(esc).join(", ")}은 추천템 성분표에 없어서 뺐어요.` : ""}</p>` : ""}${j.real.length || j.missing.length ? tb(`<table class="ing"><thead><tr><th>AI가 말한 성분</th><th>AI 추천템</th><th>다이소</th></tr></thead><tbody>${j.real.map((r) => { const y = b.same.includes(r); return `<tr><th>${esc(r)}${judged && y ? `<small>성분표 표기: ${names(b, k.match[r]).slice(0, 3).map(esc).join(", ")}</small>` : ""}</th><td>${OK}<span class="sr">있음</span></td><td>${!judged ? "비교 안 함" : y ? `${OK}<span class="sr">있음</span>` : `${NO}<span class="sr">없음</span>`}</td></tr>`; }).join("")}${j.missing.map((r) => `<tr class="off"><th>${esc(r)}</th><td>${st === "none" ? "미확인" : "성분표에 없음"}</td><td>제외</td></tr>`).join("")}</tbody></table>`) : "<p>AI가 이 제품의 성분을 이유로 말하지 않았어요.</p>"}
${judged ? `${d ? "" : `<p>가장 많이 겹친 제품은 ${ext(b.url, esc(b.name))}이에요. 2개 이상, 절반 이상 겹쳐야 비교 제품으로 보여줘요.</p>`}${st === "dose" ? "<p>AI가 함량을 이유로 들어서 “성분 확인”으로 세지 않았어요.</p>" : ""}` : `<p>성분이 2개 이상 있어야 비교해요. ${j.real.length}개로는 겹쳐도 우연일 수 있어요.</p>`}
<small>성분표 출처: ${ext(t.ingredientSource, "AI 추천템")}${judged ? `, ${ext(b.ingredientSource, d ? "다이소 제품" : esc(b.name))}` : ""}</small>
${judged ? `${fold(`다른 다이소 ${esc(N)}과 비교`, `<ol class="cand">${j.list.slice(0, 5).map((x) => `<li><span>${esc(x.name)}</span><b>${count(j.real.length, x.same.length)}</b></li>`).join("")}</ol>`)}${t.partial ? "" : fold("전성분 나란히 보기", `<p><b>${esc(t.name)}</b><br>${full(t, b.ingredients)}</p><p><b>${esc(b.name)}</b><br>${full(b, t.ingredients)}</p>`)}` : ""}`;
  } else {
    const { all: fa, ok } = c.f, one = type !== "ask" && t.one, coOk = type === "brand" || (type === "ask" && d.same), who = type === "ask" ? byAi(d, ins) : [];
    const ft = fa.length && d ? `<table class="ing ft2"><thead><tr><th>AI가 말한 특징</th><th>다이소 제품 설명</th></tr></thead><tbody>${fa.map((x, i) => `<tr><th>${esc(x.name)}</th><td>${x.ok ? "있음" : "못 찾음"}</td></tr>`).join("")}</tbody></table><small>제품 설명 출처: ${ext(t.claimUrl, "다이소 제품")}</small>${fold("AI가 특징을 말한 원문 보기", `<ul class="un">${fa.filter((x, i) => !i || fa[i - 1].quote.text !== x.quote.text).map((x) => `<li>“${esc(x.quote.text)}” ${esc(x.quote.ai)}</li>`).join("")}</ul>`)}` : "";
    s2 = `${type === "ask" ? `<p class="qq">“${esc(k.questions[d.question])}”</p><p>${ins.weeks.length}주 동안 나온 답변 ${d.of}개 중 AI 추천템은 ${d.top}개, 다이소 제품은 <b>${d.answers}개</b>에 나왔어요. 한 답변에 함께 나온 것은 ${d.together}개예요.</p><h3>다이소 제품을 추천한 AI</h3>${aiList((x) => d.byAi[x] || 0, (y) => `${y}번`)}${who.length === 1 ? `<p>${esc(who[0])} 한 곳에서만 나온 결과라, 여러 AI가 함께 추천한 것은 아니에요.</p>` : ""}${fold(`${esc(d.quote.ai)}가 다이소 제품을 추천한 원문 보기`, quote(d.quote))}` : ""}
${coOk ? `<p>${type === "ask" ? "두 제품은 같은 회사가 냈어요. " : ""}${esc(t.same.proof)} ${ext(t.same.proofUrl, "확인한 곳")}</p>` : ""}
${type === "feature" ? ft : ""}
${one ? `<p>${ext(one.url, esc(one.name))}도 “${esc(k.questions[one.question])}” 답변 ${one.of}개 중 1개에 나왔지만, 우연일 수 있어 “${GROUP.ask}”으로 세지 않았어요.</p>` : ""}
${type === "ask" && t.same && !d.same ? fold("같은 회사가 낸 다이소 제품", `<p>${ext(t.same.url, esc(t.same.name))} (${won(t.same.price)}). ${esc(t.same.proof)}</p>`) : ""}${ft && type !== "feature" ? fold(`참고: 특징 ${count(fa.length, ok.length)} 같아요`, ft) : ""}`;
  }
  const chg = p.prev === null || t.rankLabel ? "" : p.prev === t.rank ? `지난주와 같은 ${t.rank}위예요.` : `지난주 ${p.prev}위에서 이번 주 ${t.rank}위로 ${p.prev > t.rank ? "올랐어요" : "내렸어요"}.`, mx = Math.max(...ins.weeks.map((w) => p.weeks[w] || 0));
  const s3 = `${ag.length ? `<p class="agb">${dots(ag[0].n, ag[0].of)}<span>AI ${ag[0].of}곳 중 <b>${ag[0].n}곳</b>이 추천</span></p><p class="src">${md(ins.weeks.at(-1))} 주, 같은 질문에 답한 AI 기준</p>` : "<p>이번 주 답변에는 이 제품이 나오지 않았어요.</p>"}
${t.quotes.length ? fold(`AI가 한 말 원문 보기 (${t.quotes.length}개)`, t.quotes.map(quote).join("")) : ""}${fold("AI별 답과 주마다 나온 답변 수", `${ag.length ? `<p class="qq">“${esc(ag[0].q.text)}”</p>${aiList((x) => ag[0].ais.includes(x), (y) => (y ? "추천" : "말하지 않음"))}` : ""}<ol class="wk">${ins.weeks.map((w) => `<li><i style="height:${Math.round(((p.weeks[w] || 0) / mx) * 48) + 2}px"></i><b>${p.weeks[w] || 0}</b><small>${md(w)}</small></li>`).join("")}</ol>${chg ? `<p>${chg}</p>` : ""}<p class="src">GenRank 출처: ${ag.length ? `${grQ(ag[0].q.slug, "이 질문의 답변")}, ` : ""}${grCat(k)}</p>`)}`;
  const un = [...(j ? j.missing.map((m) => (st === "none" ? `${m}: 성분표를 찾지 못했어요` : `${m}: AI는 말했지만 성분표에 없어요`)) : []), ...(t.note ? [t.note] : []), ...(t.price ? [] : [`${t.name} 가격`]), co ? "색, 성분, 실제 지속력이 얼마나 비슷한지" : "성분이 얼마나 들어 있는지", "지금 매장에 재고가 있는지"];
  const s4 = `<ul class="un">${un.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${co ? "" : `<p>처음 쓰는 제품은 팔 안쪽에 먼저 발라 보세요.${t.reasons.includes("레티놀") ? " 레티놀은 따갑거나 붉어질 수 있어 밤에 조금씩 시작하고, 임신 중이거나 준비 중이면 쓰기 전에 의사와 상의하세요." : ""}</p>`}`;
  const steps = [[d ? "결과" : "찾지 못한 이유", s1], ...(co && !d && !s2.trim() ? [] : [["이어 준 근거", s2]]), ["AI 추천", s3], ["확인하지 못한 것", s4]];
  if (!d) steps.forEach((x) => { if (x[0] === "이어 준 근거") x[0] = "비교해 본 내용"; });
  return `<section class="page top">${crumbs(U, [["처음", ""], [k.tab, k.key]])}<h1>${esc(t.name)}</h1><p class="verdict ${c.met ? "g" : ""}">${esc(head)}</p>${d ? "" : `<div class="act">${save(t, k, "<span>찜하기</span>")}</div>`}</section>
${steps.map(([x, y], i) => step(i + 1, x, y, x === "확인하지 못한 것" ? "gray" : "")).join("")}
<section><a class="btn wide" href="${U(k.key)}">${esc(k.tab)} 비교 더 보기</a></section>`;
}

// 다이소가 나온 답변을 추천과 언급으로 나눈 결과
function split(ins, DA) {
  const A = DA.answers, rec = A.filter((x) => x.kind === "추천"), sc = (v) => A.filter((x) => x.scope === v).length, price = rec.filter((x) => x.why.includes("가격")), text = (s) => ins.questions.find((q) => q.slug === s).text;
  return `<section><h2>“다이소”라고 말한 답변 ${A.length}개 중 ${rec.length}개는 추천이었어요</h2><p class="sub">추천 ${rec.length}개 중 ${price.length}개가 가격을 이유로 들었어요.</p><div class="box"><dl class="trio"><div><dt>추천</dt><dd>${rec.length}개</dd></div><div><dt>언급만</dt><dd>${A.length - rec.length}개</dd></div><div><dt>비추천</dt><dd>0개</dd></div><div><dt>판단 불가</dt><dd>0개</dd></div></dl></div><p>${A.length}개 중 <b>제품 이름까지 말한 답변은 ${sc("제품")}개</b>예요. ${sc("브랜드나 라인")}개는 브랜드나 라인만, ${sc("제품 이름 없음")}개는 제품 이름 없이 말했어요.</p><details><summary>나눈 기준</summary><ul class="un"><li>낱말만 세지 않고 Claude로 앞뒤 문맥을 읽어 나눴어요. 비교 대상에 Claude도 있으니, 아래 원문으로 직접 확인해 보세요.</li><li><b>추천:</b> 질문의 답으로 고를 만한 다이소 제품이나 라인을 내세운 답변</li><li><b>언급만:</b> 파는 곳으로만 말했거나, 제품 없이 다이소 전체를 말한 답변</li><li><b>비추천:</b> 사지 말라고 하거나 피하라고 한 답변. 추천하면서 아쉬운 점을 함께 말한 것은 추천으로 셌어요.</li><li>전체 답변 ${ins.answers}개 중 다이소가 나온 ${A.length}개만 나눴어요. 나머지 ${ins.answers - A.length}개에는 다이소가 나오지 않았어요.</li></ul></details>
<details><summary>${A.length}개 모두 보기</summary><ul class="ans">${A.map((x) => `<li><b>${esc(x.item)}</b><small>${esc(x.ai)}, ${x.kind}, ${x.scope === "제품" ? "제품 이름 있음" : esc(x.scope)}${x.why ? ` (${esc(x.why)})` : ""}. ${grQ(x.slug, esc(text(x.slug)))} <span>(${md(x.week)} 주)</span></small></li>`).join("")}</ul></details></section>`;
}
// AI마다, 종류마다 다이소가 나온 답변 수. 집계 단위는 답변입니다.
function diet(kinds, ins, DA, F) {
  const kindOf = (slug) => ins.questions.find((q) => q.slug === slug).kind, hit = [...DA.answers, ...F.silent], n = (a, k) => hit.filter((x) => x.ai === a && kindOf(x.slug) === k.key).length, { L, n: T } = sumBy(ins, F), text = (x) => ins.questions.find((q) => q.slug === x).text;
  return `<h2>다이소 제품이 나온 답변 ${T}개 중 ${L[0].n}개는 ${esc(L[0].ai)}의 답변이에요</h2><p class="sub">AI마다 답변 ${ins.daiso.each}개를 똑같이 센 결과예요. 이번 ${ins.weeks.length}주 동안의 기록이고, 많이 말했다고 더 좋은 AI는 아니에요.</p><div class="box">${aiBars(ins, F)}</div>
<details><summary>이렇게 셌어요</summary><ul class="un"><li><b>세는 단위는 답변이에요.</b> 한 답변에 다이소가 여러 번 나와도 1개로 세요. AI마다 답변은 ${ins.daiso.each}개예요(질문 ${ins.questions.length}개 × ${ins.weeks.length}주).</li><li>“다이소”라는 말이 나온 답변이 ${DA.answers.length}개, 그 말 없이 다이소에서 파는 제품 이름만 나온 답변이 ${F.silent.length}개예요. 둘은 겹치지 않아요.</li><li>이름만 나온 답변은 제품 이름 전체가 맞을 때만 셌어요. 브랜드만 같은 다른 제품은 세지 않았어요. 우리가 모은 다이소 제품 이름으로만 찾아서, 빠진 것이 있을 수 있어요.</li></ul></details>
<details><summary>종류마다 보기</summary><div class="box scr"><table class="dt"><thead><tr><th>AI</th>${kinds.map((k) => `<th>${esc(k.tab)}</th>`).join("")}<th>합계</th></tr></thead><tbody>${L.map(({ ai: a, n: t }) => `<tr><th>${esc(a)}</th>${kinds.map((k) => { const x = n(a, k); return `<td${x ? "" : ' class="z"'}>${x}</td>`; }).join("")}<td><b>${t}</b></td></tr>`).join("")}</tbody></table></div></details>
<details><summary>이름만 나온 답변 ${F.silent.length}개 원문 보기</summary><ul class="ans">${F.silent.map((x) => `<li><b>${x.items.map(esc).join(", ")}</b><small>${esc(x.ai)}. ${grQ(x.slug, esc(text(x.slug)))} <span>(${md(x.week)} 주)</span></small></li>`).join("")}</ul></details>
<p class="src">GenRank 출처: ${kinds.map((k) => grCat(k, esc(k.tab))).join(", ")} <span>(${period(ins)})</span></p>`;
}
// 취향 지도: 가로는 가격을 말한 답변, 세로는 후기나 순위를 말한 답변의 비율입니다.
function tasteMap(T) {
  const X = (v) => 34 + v * 2.86, Y = (v) => 168 - v * 1.48, at = { "네이버 AI 브리핑": [0, 20, "middle"], ChatGPT: [0, -12, "middle"], Gemini: [11, 5, "start"], "네이버 AI탭": [6, 19, "start"], Claude: [-11, 5, "end"], "구글 AI 개요": [-11, 5, "end"] };
  return `<svg class="tmap" viewBox="0 0 330 212" role="img" aria-label="AI 6곳이 가격과 후기를 말한 비율을 그린 지도. 숫자는 아래 막대에 있어요."><path d="M34 18V190H322" /><path class="gr" d="M34 94H322M177 18V190" />${T.map((t) => { const p = pc(t.price, t.answers), v = pc(t.review, t.answers), [dx, dy, an] = at[t.ai]; return `<g${p > 60 && v > 60 ? ' class="on"' : ""}><circle cx="${X(p)}" cy="${Y(v)}" r="6.5"/><text x="${X(p) + dx}" y="${Y(v) + dy}" text-anchor="${an}">${esc(t.ai)}</text></g>`; }).join("")}<text class="ax" x="322" y="207" text-anchor="end">가격을 많이 말함 →</text><text class="ax" x="34" y="11">↑ 후기나 순위를 많이 말함</text></svg>`;
}
function taste(kinds, T, f) {
  const M = [["후기·순위", (t) => pc(t.review, t.answers), "%", "후기, 리뷰, 랭킹, 평점이라는 말이 나온 답변의 비율"], ["가격", (t) => pc(t.price, t.answers), "%", "가격이나 가성비를 말한 답변의 비율"], ["제품 수", (t) => t.named / t.answers, "개", "답변 하나에 말한 제품 수의 평균"], ["혼자만 말함", (t) => pc(t.only, t.products), "%", "말한 제품 중 다른 AI 5곳은 말하지 않은 제품의 비율. GenRank가 정리한 제품 이름으로 셌어요"]];
  const pn = ([name, g, u, note], i) => { const L = T.map((t) => ({ ai: t.ai, v: g(t) })).sort((a, b) => b.v - a.v), mx = L[0].v; return `<div class="pn" data-pn="t${i}"${i ? " hidden" : ""}><ul class="abr">${L.map((x) => `<li><span>${esc(x.ai)}</span><i><b class="k" style="width:${(x.v / mx) * 100}%"></b></i><em>${u === "개" ? x1(x.v) : x.v}${u}</em></li>`).join("")}</ul><p class="lim">${note}</p></div>`; };
  const mid = T.map((t) => t.mid);
  return `<section id="taste"><h2>AI 추천 취향 지도</h2><p class="fdg">답변 절반 넘게 후기나 순위를 말한 곳은 ${T.filter((t) => t.review * 2 > t.answers).sort((a, b) => b.review - a.review).map((t) => esc(t.ai)).join(", ")}뿐이에요</p><div class="box">${tasteMap(T)}</div><div class="qt" role="group" aria-label="볼 항목 고르기">${M.map((m, i) => `<button type="button" data-qt="t${i}" aria-pressed="${!i}">${m[0]}</button>`).join("")}</div><div class="box">${M.map(pn).join("")}</div>
<details><summary>자주 말한 브랜드와 가격대</summary><table class="ing bt"><tbody>${T.map((t) => `<tr><th>${esc(t.ai)}</th><td>${t.brands.map(([b, n]) => `${esc(b)} ${n}`).join(", ")}</td></tr>`).join("")}</tbody></table><p>숫자는 답변 ${T[0].answers}개 중 그 브랜드가 나온 답변 수예요. <b>가격대 취향은 차이가 거의 없었어요.</b> 비교 목록에 있는 제품만 보면, AI가 말한 제품 가격의 가운데 값이 모두 ${won(Math.min(...mid))}~${won(Math.max(...mid))}이에요.</p></details><p class="src">GenRank 답변: ${kinds.map((k) => grCat(k, esc(k.tab))).join(", ")}</p></section>`;
}
function surviveSec(f, U) {
  const bar = (title, note, p) => `<div class="sv1"><h3>${title}</h3><p class="pcn"><b>${pc(p.ok, p.n)}%</b><span>${p.n}개 중 ${p.ok}개</span></p><ul class="abr">${p.kinds.map((x) => `<li><span><a href="${U(x.k.key)}">${esc(x.k.tab)}</a></span><i><b class="${p === f.S.skin ? "g" : "k"}" style="width:${(x.ok / x.n) * 100}%"></b></i><em>${x.n}개 중 ${x.ok}개</em></li>`).join("")}</ul><p class="lim">${note}</p></div>`;
  return `<section id="survive"><h2>다이소 생존율</h2><p class="fdg">AI 추천템 가운데 비교할 다이소 제품을 찾은 비율이에요</p><div class="box">${bar("성분 기준 (스킨케어)", "AI가 말한 성분이 다이소 제품에도 2개 이상, 절반 이상 있는 제품이에요.", f.S.skin)}${bar("AI 추천 기준 (색조)", "같은 질문에 AI가 다이소 제품도 2번 이상 추천한 제품이에요.", f.S.make)}</div><p class="lim">기준이 달라서 두 비율을 합치거나 비교하지 않았어요. 대신 써도 효과가 같다는 뜻은 아니에요.</p></section>`;
}
function illusionSec(f, U) {
  const { I, gap } = f, mx = Math.max(...I.kinds.map((x) => x.tag)), b = (v, c) => `<i><b class="${c}" style="width:${(v / mx) * 100}%"></b></i>`, row = (x) => `<li><a href="${U(x.c.t.id)}"><span><b>${esc(x.c.t.name)}</b><small>${won(x.c.t.price)}, 다이소 ${won(x.c.d.price)}</small></span><em class="${x.real < 1 ? "warn2" : ""}">${x1(x.tag)}배 → ${x1(x.real)}배</em></a></li>`;
  const big = I.rows.slice().sort((a, c) => a.real / a.tag - c.real / c.tag);
  return `<section id="illusion"><h2>가격 착시</h2><p class="fdg">${gap.k.tab} 메이크업은 ${x1(gap.tag)}배 비싸 보이지만, 같은 양으로는 ${x1(gap.real)}배예요</p><div class="box"><ul class="ill">${I.kinds.slice().sort((a, c) => c.tag / c.real - a.tag / a.real).map((x) => `<li><p><b>${esc(x.k.tab)}</b><small>${x.n}쌍</small></p><div>${b(x.tag, "k2")}<em>${x1(x.tag)}배</em></div><div>${b(x.real, "r")}<em><b>${x1(x.real)}배</b></em></div></li>`).join("")}</ul><p class="lg"><i class="k2"></i>가격표로 본 차이 <i class="r"></i>같은 양으로 본 차이</p></div><p>가격과 용량을 모두 아는 ${I.rows.length}쌍 중 <b>${I.less.length}쌍은 차이가 줄고, ${I.more.length}쌍은 오히려 커졌어요.</b> ${I.flip.length}쌍은 다이소가 더 싸지 않았어요.</p><h3>차이가 가장 많이 줄어든 제품</h3><ul class="mvs">${big.slice(0, 3).map(row).join("")}</ul><details class="how"><summary>${I.rows.length}쌍 모두 보기</summary><ul class="mvs">${big.slice(3).map(row).join("")}</ul></details><p class="lim">AI 추천템이 다이소 제품의 몇 배인지 나타낸 값이고, 종류마다 가운데 값이에요. 다이소 짝이 있는 ${I.of}개 중 용량을 모르거나 단위가 다른 ${I.of - I.rows.length}개는 뺐어요. 가격은 행사에 따라 달라요.</p></section>`;
}
function missSec(kinds, ins, U, F, DA, f) {
  const ms = missed(kinds, F).map((x) => x[0]), R = reach(ins, F, DA), top = R.ais[0];
  return `<section id="miss"><h2>AI가 놓친 다이소 제품</h2><p class="fdg">성분 기준은 넘었는데, 답변 ${F.answers}개에 한 번도 나오지 않은 제품이 ${ms.length}개예요</p><ul class="mvs">${ms.slice(0, 3).map((c) => mini(c, U)).join("")}</ul><a class="btn lt" href="${U("missed")}">${ms.length}개 모두 보기</a><h3>한 곳에만 물으면 더 놓쳐요</h3><div class="box"><ul class="abr">${R.ais.map((x) => `<li><span>${esc(x.ai)}</span><i><b class="r" style="width:${(x.n / R.of) * 100}%"></b></i><em>${x.n}개</em></li>`).join("")}</ul><p class="lim">다이소 제품 이름이 나온 질문 ${R.of}개 중 AI마다 말한 질문 수예요. ${R.only.length}개는 ${esc(top.ai)}만 말했어요. ${esc(top.ai)}는 답변 하나에 제품을 많이 말하는 편이라, 다이소 제품이 나올 기회도 더 많았어요.</p></div></section>`;
}
export function insights(kinds, ins, U, voices, F, DA, T) {
  const f = labFacts(kinds, ins, F, T);
  const list = all(kinds), P = (c) => ins.kinds[c.k.key].products[c.t.id];
  const Q = ins.questions.slice().sort((x, y) => y.top[0].ais.length - x.top[0].ais.length || x.products - y.products);
  const qrow = (q) => { const n = q.top[0].ais.length, tie = q.top.filter((x) => x.ais.length === n), x = tie.find((y) => y.id) || tie[0], c = x.id && list.find((y) => y.t.id === x.id); return `<li><p>${grQ(q.slug, esc(q.text))}</p><div>${dots(n, q.asked.length)}<b>${q.asked.length}곳 중 ${n}곳</b></div>${c ? `<a href="${U(x.id)}">${esc(x.name)}<small>${/\(브랜드\)/.test(x.name) ? "제품이 아니라 브랜드 이름" : c.d ? `다이소 ${won(c.d.price)} 제품과 비교` : "비교 결과 보기"}</small></a>` : `<span>${esc(x.name)}<small>비교 목록에 없는 제품</small></span>`}${tie.length > 1 ? `<small>같은 수로 말한 제품이 더 있어요</small>` : ""}</li>`; };
  const d = F.talk.daiso, w = F.talk.sameQuestion;
  return `<section class="page">${crumbs(U, [["처음", ""], ["AI 추천 분석실"]])}<h1>AI 추천 분석실</h1><p class="sub">같은 질문 ${ins.questions.length}개를 AI 6곳에 ${ins.weeks.length}주 동안 물은 답변 ${ins.answers}개를 비교했어요.</p></section>
<nav class="qt jump" aria-label="분석 고르기">${f.rows.map(([id, t]) => `<a href="${U("ai")}" data-at="${id}">${t.replace("AI 추천 ", "").replace("AI가 ", "").replace(" 다이소 제품", " 제품")}</a>`).join("")}</nav>
${taste(kinds, T, f)}
${surviveSec(f, U)}
${illusionSec(f, U)}
${missSec(kinds, ins, U, F, DA, f)}
<section class="raw"><h2>근거와 답변 원문</h2><p class="sub">어떻게 셌는지, AI가 실제로 뭐라고 했는지 볼 수 있어요.</p>
<details class="rawd"><summary>질문마다 AI 6곳의 답 나란히 보기</summary>${same(kinds, ins, voices, U, F)}</details>
<details class="rawd"><summary>같은 질문에 얼마나 같은 답을 했나</summary><section><h2>같은 질문, 얼마나 같은 답을 했을까</h2><p class="sub">${md(ins.weeks.at(-1))} 주에 물은 질문 ${Q.length}개 중 AI ${ins.ais.length}곳이 모두 같은 제품을 말한 질문은 ${agreeAll(ins).product}개예요. ${agreeAll(ins).brand}개는 같은 브랜드만 말했어요.</p>
<h3>의견이 모인 질문</h3><ul class="qs">${Q.slice(0, 3).map(qrow).join("")}</ul><h3>의견이 갈린 질문</h3><ul class="qs">${Q.slice(-3).reverse().map(qrow).join("")}</ul>
<details><summary>나머지 질문 ${Q.length - 6}개 보기</summary><ul class="qs">${Q.slice(3, -3).map(qrow).join("")}</ul></details>
<small>많이 겹쳤다고 더 좋은 제품이라는 뜻은 아니에요. 구글이 2곳(Gemini, 구글 AI 개요), 네이버가 2곳이라 회사로는 4곳이에요. 이름만 조금 다른 코스알엑스 비타민C 23 세럼은 하나로 합쳐 셌어요.</small></section></details>
<details class="rawd"><summary>다이소 제품을 어떻게 설명했나</summary><section><h2>다이소 제품을 설명할 때는 성분보다 가격을 더 자주 말했어요</h2><div class="box">${talk(F)}</div><p class="lim"><b>조건이 다른 비교예요.</b> 다이소 쪽은 ${d.n}개뿐이고 그중 ${d.claude}개가 Claude의 설명이에요. 이번 답변에서 보인 경향이지, 모든 AI의 특성은 아니에요.</p><details><summary>이렇게 셌어요</summary><ul class="un"><li>스킨케어 답변에서 AI가 제품 하나를 설명한 부분만 셌어요. 한 줄에 제품이 여러 개인 곳은 뺐어요.</li><li>가격, 가성비, 저렴 같은 말이 있으면 가격, 세라마이드 같은 성분 이름이 있으면 성분으로 셌어요. 제품 이름에 든 성분은 빼고 셌어요.</li><li>조건을 맞춰, 같은 AI가 같은 질문에서 말한 다른 제품만 견줘도 ${w.n}개 중 가격 ${w.price}개(${pct(w.price, w.n)}%), 성분 ${w.ing}개(${pct(w.ing, w.n)}%)예요. 다이소 쪽이 가격은 더 자주, 성분은 덜 말한 것은 같아요.</li><li>답변에 나온 표현을 센 것이에요. 제품의 품질이나 성능을 평가한 것이 아니에요.</li></ul></details>${skinSrc(kinds, ins)}</section></details>
<details class="rawd"><summary>다이소가 나온 답변을 AI마다 세기</summary><section>${diet(kinds, ins, DA, F)}</section></details>
<details class="rawd"><summary>추천인지 언급인지 나눈 결과</summary>${split(ins, DA)}</details>
<details class="rawd"><summary>AI마다 자주 말한 제품</summary><section><h2>AI마다 자주 말한 제품</h2><p class="src">GenRank 출처: ${kinds.map((k) => grCat(k)).join(", ")}</p><div class="aig">${ins.ais.map((ai) => `<div><h3>${esc(ai)}</h3><ol>${list.filter((c) => P(c).ais[ai]).sort((x, y) => P(y).ais[ai] - P(x).ais[ai] || P(y).total - P(x).total).slice(0, 3).map((c) => `<li><a href="${U(c.t.id)}">${esc(c.t.name)}</a><small>${P(c).ais[ai]}번</small></li>`).join("")}</ol></div>`).join("")}</div><small>크림, 세럼, 베이스는 질문이 6개, 나머지는 5개라 앞의 세 종류가 조금 더 많이 나올 수 있어요.</small></section></details></section>`;
}

export function page({ title, desc, body, week, latest = week, checked, now, U, css, js, base = "", path = "/", ld = "", og = "/og.png" }) {
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${base ? `
<link rel="canonical" href="${base}${path}"><meta property="og:type" content="website"><meta property="og:site_name" content="${TITLE}"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${base}${path}"><meta property="og:image" content="${base}${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : `
<meta name="claude:search" content="${esc(desc)} 검색창과 비교 카드가 있는 화장품 비교 페이지.">`}
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.min.css">
<style>${css}</style>${ld}</head><body><a class="skip" href="#main">본문으로 건너뛰기</a><header><a class="logo" href="${U("")}">${TITLE}</a><nav aria-label="주요 화면"><a href="${U("all")}"${now === "all" ? ' aria-current="page"' : ""}>전체 비교</a><a href="${U("ai")}"${now === "ai" ? ' aria-current="page"' : ""}>AI 분석</a><a href="${U("saved")}"${now === "saved" ? ' aria-current="page"' : ""}>찜<span class="svn"></span></a></nav></header>
<main id="main">${body}</main><footer class="site"><b>출처: ${ext(GR, "GenRank.com")}</b><p class="old" data-week="${latest}" hidden></p><p>${latest === week ? `순위 기준 주: ${date(week)}.` : `비교에 쓴 순위: ${date(week)} 주. 지난주와 달라진 순위: ${date(latest)} 주.`} 가격 확인일: ${date(checked)}. 가격은 행사나 리뉴얼로 달라질 수 있어요. 가격과 전성분은 GenRank가 아닌 곳에서 따로 모았어요.</p></footer><p class="off-line" role="status" hidden>인터넷이 끊겼어요. 지금 화면은 볼 수 있지만, 다른 화면과 바깥 링크는 연결된 뒤에 열려요.</p><noscript><p class="off-line">검색, 거르기, 매장 메모는 자바스크립트를 켜야 쓸 수 있어요. 비교 결과는 그대로 볼 수 있어요.</p></noscript>
<p class="toast" role="status" hidden></p><dialog class="note" aria-labelledby="note-t"><h2 id="note-t">매장 직원에게 보여주세요</h2><div class="paper"><p class="nt"></p><b class="nn"></b><p class="np"></p><p class="nc"></p></div><p class="sub nw"></p><div class="act"><button type="button" class="buy" data-copy>메모 복사</button><button type="button" class="memo-x" data-close>닫기</button></div><p class="msg" role="status"></p><p class="src">${ext(STOCK, "다이소몰에서 매장 재고 찾기")}</p></dialog><script>${js}</script></body></html>`;
}
