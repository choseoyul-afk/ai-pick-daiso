import { compare, names } from "./compare.mjs";
import { swatch } from "./swatch.mjs";

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const won = (n) => Math.round(n).toLocaleString("ko-KR") + "원";
const ymd = (d) => d.split("-").map(Number);
const date = (d) => { const [y, m, dd] = ymd(d); return `${y}년 ${m}월 ${dd}일`; };
const md = (d) => { const [, m, dd] = ymd(d); return `${m}월 ${dd}일`; };
// 받침에 맞춰 조사를 붙입니다. 예: josa("토너", "을", "를") → 토너를
export const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
export const TITLE = "AI 추천템, 다이소에도 있을까?";
export const HERO = "이 화장품, 다이소에도 있을까?";
export const LEAD = "AI가 추천한 비싼 화장품, 다이소에도 비슷한 제품이 있을까요? 추천 이유와 성분을 비교해 확인해 보세요.";
const GR = "https://www.genrank.com/ko-kr";
const unit = (p) => p.unit || "ml";
const size = (p) => (p.ml ? `${p.ml}${unit(p)}` : p.size || "");
const price = (p) => (p.price ? won(p.price) : '<span class="unk">가격 미확인</span>');
const ext = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${text}<span class="sr"> (새 창)</span></a>`;
export const TYPE = { ingredient: "성분 비교", ask: "같은 질문 추천", brand: "동일 브랜드", feature: "특징 참고", none: "다이소 제품 못 찾음" };
const OK = '<i class="ck" aria-hidden="true">✓</i>', NO = '<i class="ck no" aria-hidden="true">–</i>';
const rank = (t) => `${t.rankLabel || t.rank}위`;

// 질문에서 "추천해 줘"를 뺀 짧은 글
const qs = (c) => c.k.questions[c.t.ask.question].replace(/ 추천해 줘$/, "");
// 목록 한 줄의 결과 글. 왜 비교되는지와 어디까지 확인했는지를 함께 말합니다.
export function reason(c) {
  const { t, j, st } = c;
  if (c.type === "ask") return `“${qs(c)}” 질문에 AI가 다이소 제품도 추천했어요`;
  if (c.type === "brand") return "같은 회사가 다이소에도 낸 같은 종류예요";
  if (c.type === "feature") return `AI가 말한 ${josa(c.f.ok.map((x) => x.name).join(", "), "이", "가")} 다이소 제품 설명에도 있어요. 회사는 달라요`;
  if (c.type === "none") return t.name.includes("(브랜드)") ? "AI가 브랜드 이름만 말해서 비교할 제품을 정할 수 없었어요" : !c.f.all.length ? "같은 질문에 AI가 추천한 다이소 제품을 못 찾았어요" : `같은 질문에 AI가 추천한 다이소 ${josa(t.type, "을", "를")} 못 찾았어요`;
  if (st === "yes") return `AI가 말한 ${josa(j.best.same.join(", "), "이", "가")} 두 제품 성분표에 모두 있어요`;
  if (st === "dose") return `같은 성분은 있지만, AI가 이유로 든 ${t.dose}% 함량은 확인할 수 없어요`;
  if (st === "no") return `가장 많이 겹친 다이소 제품도 ${j.real.length}개 중 ${j.best.same.length}개만 같아요`;
  return j.missing.length && !j.real.length ? "AI가 말한 성분이 성분표에 없어 비교하지 못했어요" : `확인된 성분 이유가 ${j.real.length}개뿐이라 판정하지 않았어요`;
}
// 추천 일치도: 이 제품을 가장 많은 AI가 함께 말한 질문을 고릅니다. 다이소 비교 판정에는 쓰지 않습니다.
export const agree = (id, ins) => ins.questions.filter((q) => q.ours[id]).map((q) => ({ q, n: q.ours[id].length, of: q.asked.length, ais: q.ours[id] })).sort((a, b) => b.n - a.n);
const dots = (n, of) => `<span class="dots" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i${i < n ? ' class="on"' : ""}></i>`).join("")}</span>`;
const badge = (c) => `<span class="ty${c.type === "ingredient" && !c.met ? "" : ` ty-${c.type}`}">${TYPE[c.type]}</span>`;
const seg = (n, of) => `<span class="seg" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i${i < n ? ' class="on"' : ""}></i>`).join("")}</span>`;
function score(c) {
  const fs = c.f && c.f.all.length ? [c.f.all.length, c.f.ok.length] : null;
  if (c.type === "ask") return `<b class="good">답변 ${c.d.of}개 중 ${c.d.answers}개가 다이소도 추천</b>`;
  if (c.type === "brand") return fs ? `<b>특징은 ${fs[0]}개 중 ${fs[1]}개 일치</b>${seg(fs[1], fs[0])}` : `<b class="good">회사, 종류 일치</b>`;
  if (c.type === "feature") return `<b>특징 ${fs[0]}개 중 ${fs[1]}개 일치</b>${seg(fs[1], fs[0])}`;
  if (c.type === "none") return `<b>비교 대상 없음</b>`;
  const { real, best } = c.j, n = best.same.length;
  if (c.st === "few" || c.st === "none") return `<b>판정 보류</b>`;
  return `<b${c.met ? ' class="good"' : ""}>성분 ${real.length}개 중 ${n}개 일치</b>${seg(n, real.length)}`;
}
const gapText = (c) => (!c.d ? "" : c.gap === null ? '<span class="unk">가격 차이 계산 불가</span>' : c.gap > 0 ? `<b>${won(c.gap)}</b> 차이` : "가격 차이 없음");

// 목록에서는 문장 대신 짧은 태그로 보여줍니다. 초록은 확인된 것, 회색은 다르거나 확인하지 못한 것입니다.
function tags(c) {
  const T = (ok, x) => `<li${ok ? ' class="y"' : ""}>${esc(x)}</li>`;
  if (c.type === "ask") return `<p class="why">“${esc(qs(c))}” 질문에 AI가 추천한 제품</p>${c.d.same || c.f.ok.length ? `<ul class="tg">${c.d.same ? T(1, "같은 회사") : ""}${c.f.ok.map((x) => T(1, x.name)).join("")}</ul>` : ""}`;
  if (c.type === "brand") return `<ul class="tg">${T(1, "같은 회사")}${c.f.ok.map((x) => T(1, x.name)).join("")}${c.f.all.length && !c.f.ok.length ? T(0, "겹치는 특징 못 찾음") : ""}</ul>`;
  if (c.type === "feature") return `<ul class="tg">${c.f.ok.map((x) => T(1, x.name)).join("")}${T(0, "회사 다름")}</ul>`;
  if (c.type === "ingredient" && c.met) return `<ul class="tg">${c.j.real.map((x) => T(c.j.best.same.includes(x), c.j.best.same.includes(x) ? x : `${x} 없음`)).join("")}</ul>`;
  return `<p class="why">${esc(reason(c))}</p>`;
}
export function card(c, U, cat, ins) {
  const { t, k, d } = c, ag = agree(t.id, ins)[0], q = [t.name, t.genrankName, t.brand, t.company, d && d.name, t.type, k.noun, ...(t.reasons || []), ...(t.features || []).map((x) => x.name)].filter(Boolean).join(" ").toLowerCase().replace(/\s+/g, "");
  return `<li class="card" data-q="${esc(q)}" data-rank="${t.rank}" data-price="${t.price || ""}" data-gap="${c.gap ?? ""}" data-agree="${ag ? ag.n : 0}" data-type="${c.type}" data-met="${c.met ? 1 : 0}" data-kind="${k.key}">
<div class="hd"><span class="rk">${swatch(k.key)}<span>${cat ? `${esc(k.tab)} ` : ""}AI 추천 <b>${rank(t)}</b></span></span>${badge(c)}</div>
${ag ? `<p class="ag">${dots(ag.n, ag.of)}<span>같은 질문에 AI ${ag.of}곳 중 <b>${ag.n}곳</b>이 추천</span></p>` : `<p class="ag">이번 주 답변에는 나오지 않았어요</p>`}
<dl class="two"><div><dt>AI 추천템</dt><dd><span class="nm">${esc(t.name)}</span><span class="pr">${price(t)}</span></dd></div>
<div class="${d ? "ds" : "ds off"}"><dt>다이소</dt><dd>${d ? `<span class="nm">${esc(d.name)}</span><span class="pr">${price(d)}</span>` : `<span class="nm">기준에 맞는 제품 없음</span>`}</dd></div></dl>
${tags(c)}
<div class="ft"><span class="sc">${score(c)}</span><span class="gp">${gapText(c)}${c.per && c.per[0] < c.per[1] ? `<small>1${unit(t)}로 따지면 더 싸지 않아요</small>` : ""}</span></div>
<a class="btn" href="${U(t.id)}">상세 비교<span class="sr"> ${esc(t.name)}</span></a></li>`;
}

const crumbs = (U, list) => `<nav class="crumb" aria-label="현재 위치">${list.map(([n, p]) => (p === undefined ? `<span>${esc(n)}</span>` : `<a href="${U(p)}">${esc(n)}</a>`)).join('<i aria-hidden="true">›</i>')}</nav>`;
const cats = (kinds, U, now) => `<nav class="cats" aria-label="화장품 종류">${kinds.map((k) => `<a href="${U(k.key)}"${k.key === now ? ' aria-current="page"' : ""}>${swatch(k.key)}<span>${esc(k.tab)}<small>${k.top.length}개</small></span></a>`).join("")}</nav>`;
const all = (kinds) => kinds.flatMap((k) => k.top.map((t) => compare(t, k)));
export const tally = (list) => ({ total: list.length, met: list.filter((c) => c.met).length, ingredient: list.filter((c) => c.type === "ingredient" && c.met).length, brand: list.filter((c) => c.type === "brand").length, ask: list.filter((c) => c.type === "ask").length, feature: list.filter((c) => c.type === "feature").length });
const period = (ins) => `${date(ins.weeks[0])} 주부터 ${md(ins.weeks.at(-1))} 주까지 ${ins.weeks.length}주`;

const searchBox = (U, id, live) => `<form class="find" role="search" action="${U("all")}" method="get"${live ? " data-live" : ""}><label class="sr" for="${id}">화장품 이름으로 찾기</label><input id="${id}" name="q" type="search" placeholder="예: 헤라 블랙 쿠션, 레티놀" autocomplete="off" enterkeyhint="search"><button type="submit">찾기</button></form>`;

// 제품 이름, 성분, 종류에 실제로 있는 낱말만 씁니다(테스트에서 확인).
export const KEYWORDS = ["레티놀", "세라마이드", "히알루론산", "쿠션", "마스카라", "틴트"];
const GO = '<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
export function home(kinds, ins, U) {
  const list = all(kinds), n = tally(list), pick = kinds.map((k) => k.top.map((t) => compare(t, k)).find((c) => c.met)).filter(Boolean);
  const idx = list.map((c) => ({ n: c.t.name, d: c.d ? c.d.name : "", u: U(c.t.id), t: TYPE[c.type], g: c.gap }));
  return `<section class="hero"><h1>${HERO.replace(", ", ",<br>")}</h1><p>${LEAD}</p>${searchBox(U, "q-home", true)}<div class="sug" hidden></div><script type="application/json" class="idx">${JSON.stringify(idx).replace(/</g, "\\u003c")}</script>
<ul class="kw" aria-label="성분과 종류로 바로 찾기">${KEYWORDS.map((w) => `<li><a href="${U("all")}${U("") === "/" ? `?q=${encodeURIComponent(w)}` : ""}" data-k="${w}">${w}</a></li>`).join("")}</ul></section>
<section class="pick"><h2>스킨케어 <small>같은 성분 찾기</small></h2><ul class="big3">${kinds.filter((k) => k.mode !== "company").map((k) => { const m = tally(k.top.map((t) => compare(t, k))); return `<li><a href="${U(k.key)}">${swatch(k.key)}<span><b>${esc(k.tab)}</b><small>${m.total}개 중 <em>${m.met}개</em>는 다이소에도 같은 성분</small></span>${GO}</a></li>`; }).join("")}</ul>
<h2>메이크업 <small>같은 질문에 AI가 추천한 다이소 제품</small></h2><ul class="sm3">${kinds.filter((k) => k.mode === "company").map((k) => `<li><a href="${U(k.key)}">${swatch(k.key)}<b>${esc(k.tab)}</b><small>${k.top.length}개</small></a></li>`).join("")}</ul></section>
<section><h2>이번 주 주요 비교 제품</h2><p class="sub">종류마다 기준을 충족한 제품 중 순위가 가장 높은 것이에요. ${md(kinds[0].week)} 주 기준이에요.</p><ul class="cards">${pick.map((c) => card(c, U, true, ins)).join("")}</ul><a class="btn wide" href="${U("all")}">${n.total}개 전체 보기</a></section>
<section><h2>이렇게 비교해요</h2><ul class="kinds3"><li><span class="ty ty-ingredient">${TYPE.ingredient}</span><b>${n.ingredient}개 충족</b><p>크림, 세럼, 토너. AI가 말한 성분이 두 제품 성분표에 모두 있는지 확인했어요.</p></li><li><span class="ty ty-ask">${TYPE.ask}</span><b>${n.ask}개 충족</b><p>립, 베이스, 아이. 같은 질문에 AI가 다이소 제품도 추천했는지 답변 원문에서 확인했어요. 답변 2개 이상에 나와야 해요.</p></li><li><span class="ty ty-brand">${TYPE.brand}</span><b>${n.brand}개 충족</b><p>같은 질문에 나온 다이소 제품이 부족할 때, 같은 회사가 다이소에도 같은 종류를 냈는지 봐요.</p></li></ul></section>
<section><h2>AI들은 같은 제품을 추천할까요?</h2><p class="sub">같은 질문 ${ins.questions.length}개를 AI ${ins.ais.length}곳에 했더니, ${ins.questions.filter((q) => q.top[0].ais.length === q.asked.length).length}개 질문에서만 ${ins.ais.length}곳이 모두 같은 제품을 말했어요.</p><p class="sub">AI 답변 ${ins.answers}개를 읽었어요. AI ${ins.ais.length}곳이 ${period(ins)} 동안 답한 내용이에요. 출처는 ${ext(GR, "GenRank.com")}이에요.</p><a class="btn wide" href="${U("ai")}">AI 의견 비교 보기</a></section>`;
}

const SORT = `<label class="sort">정렬<select><option value="rank">AI 추천 순위순</option><option value="price">AI 추천템 가격 낮은 순</option><option value="gap">가격 차이 큰 순</option><option value="agree">AI 의견이 모인 순</option></select></label>`;
// 해당 제품이 하나도 없는 필터는 만들지 않습니다.
function listing(list, U, withCat, ins, tools = "") {
  const has = (f) => list.some(f), chip = (v, name, n) => `<button type="button" data-f="${v}" aria-pressed="${v === "all"}">${name} <span>${n}</span></button>`, types = ["ingredient", "ask", "brand", "feature"].filter((y) => has((c) => c.type === y));
  return `<div data-list>${tools}<div class="tools"><div class="chips" role="group" aria-label="비교 결과로 거르기">${chip("all", "전체", list.length)}${has((c) => c.met) ? chip("met", "비교 기준 충족", list.filter((c) => c.met).length) : ""}${types.length > 1 || withCat ? types.map((y) => chip(y, TYPE[y], list.filter((c) => c.type === y).length)).join("") : ""}</div>${SORT}</div>
<p class="cnt" aria-live="polite">${list.length}개</p><ul class="cards">${list.map((c) => card(c, U, withCat, ins)).join("")}</ul><div class="empty" hidden><b>맞는 제품이 없어요</b><p>지금은 GenRank 순위에 오른 제품만 비교하고 있어요. 다른 이름으로 찾거나 조건을 풀어 보세요.</p><button type="button" class="btn" data-reset>조건 지우기</button></div></div>`;
}

export function everything(kinds, ins, U) {
  const list = all(kinds).sort((a, b) => a.t.rank - b.t.rank);
  return `<section class="page">${crumbs(U, [["처음", ""], ["전체"]])}<h1>비교한 화장품 ${list.length}개</h1>${listing(list, U, true, ins, searchBox(U, "q-all"))}</section>`;
}

export function category(k, kinds, ins, U) {
  const list = k.top.map((t) => compare(t, k)), n = tally(list), co = k.mode === "company";
  return `<section class="page">${crumbs(U, [["처음", ""], [k.tab]])}<h1>AI가 추천한 ${esc(k.noun)}, 다이소와 비교</h1><p class="sub">${co ? `${list.length}개 중 ${n.ask}개는 같은 질문에 AI가 다이소 제품도 추천했어요.${n.brand ? ` ${n.brand}개는 같은 회사가 다이소에도 냈어요.` : ""}` : `${list.length}개 중 ${n.met}개는 AI가 말한 성분이 다이소 제품에도 있어요. 효과가 같다는 뜻은 아니에요.`}</p>${cats(kinds, U, k.key)}${listing(list, U, false, ins)}</section>
${k.direct.length ? `<section><h2>AI가 다이소 제품을 직접 말한 답변</h2><p class="sub">AI가 답변에서 이름을 말한 제품이에요. 성분이나 효과를 확인한 것은 아니에요.</p><ul class="rows">${k.direct.map((d) => `<li><div><b>${esc(d.name)}</b><span class="pr">${won(d.price)}</span></div><small>AI 답변 ${k.answers}개 중 ${d.answers}개. ${ext(`${GR}/q/${d.quote.question}`, `${esc(d.quote.ai)} 답변 원문`)} (${md(d.quote.week)} 주)</small></li>`).join("")}</ul></section>` : ""}
<section><h2>이렇게 비교했어요</h2>${co ? `<p>${josa(k.noun, "은", "는")} 성분보다 색과 사용감이 중요해서 AI 답변으로 비교했어요. 먼저 AI 추천템이 가장 많이 나온 질문을 고르고, 같은 질문에 AI가 다이소 제품도 추천했는지 답변 원문에서 셌어요. 답변 2개 이상에 나와야 “${TYPE.ask}”이에요.</p><p>없으면 같은 회사가 다이소에도 같은 종류를 냈는지 봤어요. ${k.group}는 같은 아모레퍼시픽 그룹이지만 다른 브랜드라서 “동일 브랜드”로 세지 않았어요. 둘 다 없고 AI가 말한 특징만 제품 설명과 겹치면 “${TYPE.feature}”로 보여주고, 기준 충족으로 세지 않았어요.</p><p>같은 질문에 추천됐다고 품질이나 색이 같다는 뜻은 아니에요.</p>` : `<p>AI가 그 제품을 두고 말한 성분 가운데 실제 성분표에도 있는 것만 비교 기준으로 삼았어요. 다이소 제품 하나와 2개 이상, 그리고 절반 이상 같아야 “기준 충족”이에요.${k.top.some((t) => t.unit === "매") ? " 토너는 토너끼리, 패드는 패드끼리 비교했어요." : ""}</p><p>“촉촉해요” 같은 사용감과 거의 모든 제품에 든 글리세린은 뺐어요. 다이소 제품은 ${k.daiso.length}개를 확인했고, 전부 본 것은 아니에요.</p>`}<small>AI 답변 ${k.answers}개, 질문 ${k.asked}개. 순위 출처: ${ext(`${GR}/c/${k.category}`, `GenRank.com ${esc(k.rankName)}`)}</small></section>`;
}

const step = (n, title, body, cls = "") => `<section class="step ${cls}"><h2><span>${n}</span>${title}</h2>${body}</section>`;
export function detail(t, k, ins, U) {
  const c = compare(t, k), { d, j, st, type } = c, p = ins.kinds[k.key].products[t.id], ag = agree(t.id, ins), N = unit(t) === "매" ? "패드" : k.noun;
  const head = { ask: `같은 질문에 AI가 다이소 제품도 추천했어요`, ingredient: { yes: `AI가 말한 성분 ${j && j.real.length}개 중 ${j && j.best.same.length}개가 다이소 제품에도 있어요`, dose: `같은 성분은 있지만 ${t.dose}% 함량은 확인할 수 없어요`, no: `기준을 충족한 다이소 ${josa(N, "을", "를")} 못 찾았어요`, few: "비교할 성분 이유가 부족해 판정하지 않았어요", none: "성분표를 못 찾아 판정하지 않았어요" }[st], brand: `같은 회사가 다이소에도 ${josa(t.type || "", "을", "를")} 냈어요`, feature: `AI가 말한 특징 ${c.f && c.f.all.length}개 중 ${c.f && c.f.ok.length}개가 다이소 제품 설명에도 있어요`, none: `다이소에서 비교할 ${josa(t.type || "", "을", "를")} 못 찾았어요` }[type];
  const headline = typeof head === "string" ? head : head;
  const box = (who, x, sub, note) => `<div class="${x ? (who === "다이소" ? "ds" : "") : "off"}"><span class="who">${who}</span>${x ? `<b class="nm">${esc(x.name)}</b><span class="pr">${price(x)}</span><small>${[size(x), note].filter(Boolean).map(esc).join(", ")}</small>${x.url ? ext(x.url, sub) : ""}` : `<b class="nm">기준에 맞는 제품 없음</b>`}</div>`;
  const s1 = `<div class="ty-row">${badge(c)}${c.met ? `<span class="ok">${OK}비교 기준 충족</span>` : ""}</div><div class="vs">${box(`AI 추천 ${rank(t)}`, t, "제품 정보", t.price ? t.priceNote : "")}${box("다이소", d, "제품 정보", "")}</div><p>${esc(reason(c))}.</p>`;
  const s2 = !d ? "<p>비교할 다이소 제품이 없어 가격 차이를 계산하지 않았어요.</p>" : c.gap === null ? `<p><b class="unk">가격 미확인</b></p><p>AI 추천템의 가격을 확인하지 못해 차이를 계산하지 않았어요. 다이소 제품은 ${won(d.price)}이에요.</p>`
    : `<p class="big">${won(c.gap)} 차이</p><table><tbody><tr><th>${esc(t.name)}</th><td>${won(t.price)}</td></tr><tr><th>${esc(d.name)}</th><td>${won(d.price)}</td></tr>${c.per ? `<tr><th>1${unit(t)} 값</th><td>${won(c.per[0])} / ${won(c.per[1])}</td></tr>` : ""}</tbody></table>${c.per ? `<p>${c.per[0] < c.per[1] ? `1${unit(t)}로 따지면 다이소 제품이 더 싸지 않아요.` : `1${unit(t)} 값은 AI 추천템이 ${(c.per[0] / c.per[1]).toFixed(1)}배예요.`}</p>` : `<p>용량이 서로 달라요${size(t) && size(d) ? ` (${esc(size(t))}, ${esc(size(d))})` : ""}. 용량을 맞춘 값은 계산하지 않았어요.</p>`}`;
  const chg = p.prev === null || t.rankLabel ? "" : p.prev === t.rank ? `지난주와 같은 ${t.rank}위예요.` : `지난주 ${p.prev}위에서 이번 주 ${t.rank}위로 ${p.prev > t.rank ? "올랐어요" : "내렸어요"}.`;
  const mx = Math.max(...ins.weeks.map((w) => p.weeks[w] || 0));
  const s3 = `${type === "ingredient" ? `<p>AI가 말한 성분</p><ul class="tags">${t.reasons.length ? t.reasons.map((x) => `<li>${esc(x)}</li>`).join("") : "<li>성분을 말하지 않음</li>"}</ul>${t.feel && t.feel.length ? `<p>성분 말고 든 이유: ${t.feel.map(esc).join(", ")}</p>` : ""}` : (c.f.all.length ? `<p>AI가 말한 특징</p><ul class="tags">${c.f.all.map((x) => `<li>${esc(x.name)}</li>`).join("")}</ul>` : `<p>비교할 만한 특징을 따로 정리하지 못했어요. 아래 원문에서 확인할 수 있어요.</p>`)}
${ag.length ? `<h3>같은 질문에 AI ${ag[0].of}곳 중 ${ag[0].n}곳이 추천했어요</h3><p class="qq">“${esc(ag[0].q.text)}”</p><ul class="ais">${ag[0].q.asked.slice().sort((x, y) => ins.ais.indexOf(x) - ins.ais.indexOf(y)).map((x) => { const y = ag[0].ais.includes(x); return `<li class="${y ? "" : "off"}">${esc(x)}<b>${y ? "추천" : "말하지 않음"}</b></li>`; }).join("")}</ul>${ag.length > 1 ? `<small>다른 질문 ${ag.length - 1}개에서도 ${ag.slice(1).map((x) => `${x.n}곳`).join(", ")}이 말했어요.</small>` : ""}<small>${md(ins.weeks.at(-1))} 주 답변 기준이에요. 많이 겹쳤다고 더 좋은 제품이라는 뜻은 아니고, 다이소 비교 판정에도 넣지 않았어요.</small>` : "<p>이번 주 답변에는 이 제품이 나오지 않았어요.</p>"}
<h3>주마다 나온 답변 수</h3><ol class="wk">${ins.weeks.map((w) => `<li><i style="height:${Math.round(((p.weeks[w] || 0) / mx) * 48) + 2}px"></i><b>${p.weeks[w] || 0}</b><small>${md(w)}</small></li>`).join("")}</ol>${chg ? `<p>${chg}</p>` : ""}`;
  const quote = (x) => `<blockquote><p>“${esc(x.text)}”</p><footer>${esc(x.ai)}, ${date(x.week)} 주<br>질문: ${esc(k.questions[x.question])}<br>${ext(`${GR}/q/${x.question}`, "GenRank에서 원문 보기")}</footer></blockquote>`;
  const s4 = `${t.quotes.map(quote).join("")}${type === "ask" ? `<h3>다이소 제품을 추천한 답변</h3>${quote(d.quote)}` : ""}${t.ref ? `<h3>AI가 따로 말한 다이소 제품</h3><p>${ext(t.ref.url, esc(t.ref.name))} (${won(t.ref.price)}). 특징이 충분히 겹치는지 확인하지 못해 비교 제품으로 세지 않았어요.</p>${quote(t.ref.quote)}` : ""}<small>따옴표 안은 AI가 쓴 글 그대로예요. 사실인지는 따로 확인해야 해요.</small>`;
  const b = j && j.best, full = (x, o) => x.ingredients.map((i) => (o.includes(i) ? `<mark>${esc(i)}</mark>` : esc(i))).join(", ");
  let s5;
  if (type === "ingredient") {
    const judged = !["few", "none"].includes(st), pct = judged ? Math.round((b.same.length / j.real.length) * 100) : null;
    s5 = `<dl class="nums"><div><dt>비교 기준</dt><dd>${j.real.length}개</dd></div><div class="${judged && b.same.length ? "g" : ""}"><dt>일치한 성분</dt><dd>${judged ? `${b.same.length}개` : "–"}</dd></div><div><dt>확인 안 된 성분</dt><dd>${j.missing.length}개</dd></div><div><dt>성분 이유 일치율</dt><dd>${judged ? `${pct}%` : "–"}</dd></div></dl>
<p class="warn">일치율은 AI가 말한 성분이 몇 개나 겹치는지만 뜻해요. 효과가 비슷한 정도가 아니에요.</p>
${j.real.length ? `<table class="ing"><thead><tr><th>AI가 말한 성분</th><th>AI 추천템</th><th>${judged ? "다이소" : "다이소 비교"}</th></tr></thead><tbody>${j.real.map((r) => { const y = b.same.includes(r); return `<tr><th>${esc(r)}${judged && y ? `<small>${names(b, k.match[r]).slice(0, 3).map(esc).join(", ")}</small>` : ""}</th><td>${OK}<span class="sr">있음</span></td><td>${!judged ? "안 함" : y ? `${OK}<span class="sr">있음</span>` : `${NO}<span class="sr">없음</span>`}</td></tr>`; }).join("")}${j.missing.map((r) => `<tr class="off"><th>${esc(r)}</th><td>${st === "none" ? "미확인" : "성분표에 없음"}</td><td>제외</td></tr>`).join("")}</tbody></table>` : ""}
${judged ? `<p>${d ? "비교한" : "가장 많이 겹친"} 다이소 제품은 ${ext(b.url, esc(b.name))}이에요. ${c.met ? "2개 이상, 절반 이상 겹쳐 기준을 충족했어요." : st === "dose" ? "AI가 함량을 이유로 들어서 기준 충족으로 세지 않았어요." : "2개 이상, 절반 이상 겹쳐야 하는 기준에 못 미쳤어요."}</p><details><summary>다른 다이소 ${esc(N)}과 비교한 결과</summary><ol class="cand">${j.list.slice(0, 5).map((x) => `<li><span>${esc(x.name)}</span><b>${j.real.length}개 중 ${x.same.length}개</b></li>`).join("")}</ol></details>${t.partial ? "" : `<details><summary>전성분 나란히 보기</summary><p><b>${esc(t.name)}</b><br>${full(t, b.ingredients)}</p><p><b>${esc(b.name)}</b><br>${full(b, t.ingredients)}</p></details>`}` : `<p>성분 이유가 2개 이상 있어야 비교해요. ${j.real.length}개로는 겹쳐도 우연일 수 있어 판정하지 않았어요.</p>`}
<small>전성분 출처: ${ext(t.ingredientSource, esc(t.name))}${judged ? `, ${ext(b.ingredientSource, esc(b.name))}` : ""}</small>`;
  } else {
    const cr = (y, n, v) => `<tr class="${y ? "" : "off"}"><th>${n}</th><td>${y ? OK : NO}${v}</td></tr>`;
    const { all: fa, ok } = c.f;
    const one = type !== "ask" && t.one;
    s5 = `${type === "ask" ? `<p class="qq">“${esc(k.questions[d.question])}”</p><dl class="nums"><div><dt>이 질문의 AI 답변</dt><dd>${d.of}개</dd></div><div><dt>AI 추천템이 나온 답변</dt><dd>${d.top}개</dd></div><div class="g"><dt>다이소 제품이 나온 답변</dt><dd>${d.answers}개</dd></div><div><dt>둘이 함께 나온 답변</dt><dd>${d.together}개</dd></div></dl><p>다이소 제품을 추천한 AI는 ${d.ais.map(esc).join(", ")}예요. ${ins.weeks.length}주 동안 AI ${ins.ais.length}곳의 답변을 셌어요.</p><p class="warn">같은 질문에 추천됐다는 뜻이에요. 품질이 비슷하다고 확인한 것은 아니에요.</p>`.replace(/([가-힣A-Za-z ]+)예요\. (?=\d)/, (m, x) => `${josa(x, "이에요", "예요")}. `) : ""}<table class="ing"><tbody>${cr(type === "brand" || (type === "ask" && d.same), "같은 회사", type === "brand" || (type === "ask" && d.same) ? "확인함" : d ? "다른 회사" : "못 찾음")}${type === "none" ? "" : cr(1, "같은 종류", esc(t.type))}${cr(0, "성분", "비교하지 않음")}${cr(0, "색", "비교하지 않음")}</tbody></table>
${type === "brand" || (type === "ask" && d.same) ? `<p>${esc(t.same.proof)} ${ext(t.same.proofUrl, "확인한 곳")}</p>` : ""}
${one ? `<p>${ext(one.url, esc(one.name))} (${won(one.price)})도 “${esc(k.questions[one.question])}”의 답변 ${one.of}개 중 ${one.answers}개에 나왔어요. 2개가 안 돼 기준 충족으로 세지 않았어요.</p>` : ""}
${type === "ask" && t.same && !d.same ? `<h3>같은 회사가 낸 다이소 제품</h3><p>${ext(t.same.url, esc(t.same.name))} (${won(t.same.price)}). ${esc(t.same.proof)}</p>` : ""}
${fa.length && d ? `<h3>참고: 특징은 ${fa.length}개 중 ${ok.length}개가 겹쳐요</h3><table class="ing ft2"><thead><tr><th>AI가 말한 특징</th><th>다이소 제품 설명</th></tr></thead><tbody>${fa.map((x, i) => `<tr><th>${esc(x.name)}${i && fa[i - 1].quote.text === x.quote.text ? "" : `<small>“${esc(x.quote.text)}” ${esc(x.quote.ai)}</small>`}</th><td>${x.ok ? `${OK}있음` : `${NO}못 찾음`}</td></tr>`).join("")}</tbody></table>
<p class="warn">제품 설명은 파는 쪽이 쓴 글이에요. 직접 써 보고 비교한 결과가 아니에요.</p><small>제품 설명 출처: ${ext(t.claimUrl, esc(d.name))}</small>` : ""}
${type === "brand" && fa.length && ok.length * 2 < fa.length ? `<p>같은 회사라도 특징은 많이 겹치지 않아요. 같은 느낌을 기대하고 사면 다를 수 있어요.</p>` : ""}
${type === "brand" && t.also ? `<h3>특징이 더 많이 겹치는 다이소 제품</h3><p>${ext(t.also.url, esc(t.also.name))} (${won(t.also.price)}). 회사는 다르지만 ${josa(t.also.ok.map(esc).join(", "), "이", "가")} 제품 설명에 있어요.</p>` : ""}
${type === "none" ? `<p>다이소에서 ${esc(josa(t.company, "이", "가"))} 낸 ${esc(josa(t.type, "을", "를"))} 찾지 못했어요. ${esc(reason(c))}. 새로 나왔을 수도 있어요.</p>` : ""}${type !== "brand" && t.near ? `<p>${esc(t.near)}</p>` : ""}`;
  }
  const un = [...(j ? j.missing.map((m) => (st === "none" ? `${m}: 성분표를 찾지 못했어요` : `${m}: AI는 말했지만 성분표에서 확인되지 않았어요`)) : []), ...(t.note ? [t.note] : []), ...(t.price ? [] : [`${t.name} 가격`]), ...(type === "ingredient" ? ["성분이 얼마나 들어 있는지 (성분표에는 양이 나오지 않아요)"] : ["색과 성분이 얼마나 비슷한지", "실제로 발랐을 때 지속력과 마무리가 비슷한지"]), "지금 매장에 재고가 있는지"];
  const s6 = `<ul class="un">${un.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const s7 = `<p>${type === "ingredient" ? "같은 성분이 들어 있다는 뜻이지, 효과가 같다는 뜻이 아니에요. 성분이 모두 겹쳐도 들어간 양과 만드는 방법이 다르면 다른 제품이에요." : type === "brand" ? "회사가 같다는 뜻이지, 같은 제품이라는 뜻이 아니에요. 다이소 매장에서 먼저 색과 사용감을 확인해 보세요." : type === "ask" ? "같은 질문에 AI가 추천했다는 뜻이지, 품질이나 사용감이 같다는 뜻이 아니에요. 다이소 매장에서 먼저 색과 사용감을 확인해 보세요." : type === "feature" ? "제품 설명에 같은 특징이 적혀 있다는 뜻이지, 효과나 사용감이 같다는 뜻이 아니에요. 다이소 매장에서 먼저 색과 사용감을 확인해 보세요." : "AI의 추천은 검증이 아니에요. 사기 전에 색과 사용감을 먼저 확인해 보세요."}</p>${type === "ingredient" ? `<p>처음 쓰는 제품은 팔 안쪽에 먼저 발라 보세요.${t.reasons.includes("레티놀") ? " 레티놀은 따갑거나 붉어질 수 있어 밤에 조금씩 시작하고, 임신 중이거나 준비 중이면 쓰기 전에 의사와 상의하세요." : ""}</p>` : ""}<p>가격은 ${date(k.checked)}에 확인했고 행사에 따라 달라질 수 있어요. 리뉴얼되면 성분도 바뀔 수 있으니 용기 뒷면을 확인하세요.</p>`;
  return `<section class="page top">${crumbs(U, [["처음", ""], [k.tab, k.key], [t.name]])}<h1>${esc(t.name)}</h1><p class="verdict ${c.met ? "g" : ""}">${esc(headline)}</p></section>
${step(1, "두 제품 비교", s1)}${step(2, "가격 차이", s2)}${step(3, "AI가 추천한 이유", s3)}${step(4, "AI 답변 원문", s4)}${step(5, type === "ingredient" ? "성분표와 비교한 결과" : "확인한 결과", s5)}${step(6, "확인하지 못한 것", s6, "gray")}${step(7, "어디까지 믿을 수 있나요", s7)}
<section><a class="btn wide" href="${U(k.key)}">${esc(k.tab)} 비교 더 보기</a></section>`;
}

export function insights(kinds, ins, U) {
  const list = all(kinds), P = (c) => ins.kinds[c.k.key].products[c.t.id], a = (c) => `<a href="${U(c.t.id)}">${esc(c.t.name)}</a>`;
  const move = list.filter((c) => !c.t.rankLabel && P(c).prev && P(c).prev !== c.t.rank).sort((x, y) => Math.abs(P(y).prev - y.t.rank) - Math.abs(P(x).prev - x.t.rank)).slice(0, 8);
  const Q = ins.questions.slice().sort((x, y) => y.top[0].ais.length - x.top[0].ais.length || x.products - y.products);
  const qrow = (q) => { const n = q.top[0].ais.length, tie = q.top.filter((x) => x.ais.length === n), x = tie.find((y) => y.id) || tie[0], c = x.id && list.find((y) => y.t.id === x.id); return `<li><p>${esc(q.text)}</p><div>${dots(n, q.asked.length)}<b>${q.asked.length}곳 중 ${n}곳</b></div>${c ? `<a href="${U(x.id)}">${esc(x.name)}<small>${c.d ? `다이소 ${won(c.d.price)} 제품과 비교` : "비교 결과 보기"}</small></a>` : `<span>${esc(x.name)}<small>비교 목록에 없는 제품</small></span>`}${tie.length > 1 ? `<small>같은 수로 말한 제품이 더 있어요</small>` : ""}</li>`; };
  const bars = (o, of, n) => `<ul class="bars">${Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, n).map(([w, v]) => `<li><span>${esc(w)}</span><i><b style="width:${(v / of) * 100}%"></b></i><em>${v}개</em></li>`).join("")}</ul>`;
  return `<section class="page">${crumbs(U, [["처음", ""], ["AI 추천 분석"]])}<h1>AI ${ins.ais.length}곳은 무엇을 추천했을까</h1><p class="sub">AI 답변 ${ins.answers}개를 세었어요. 수집 기간은 ${period(ins)}, 출처는 ${ext(GR, "GenRank.com")}이에요. </p></section>
<section><h2>같은 질문, 얼마나 같은 답을 했을까</h2><p class="sub">${md(ins.weeks.at(-1))} 주에 AI ${ins.ais.length}곳에 같은 질문 ${Q.length}개를 했을 때, 같은 제품을 말한 AI가 가장 많은 순서예요.</p>
<ul class="qs">${Q.slice(0, 6).map(qrow).join("")}</ul><h3>의견이 가장 갈린 질문</h3><ul class="qs">${Q.slice(-3).reverse().map(qrow).join("")}</ul>
<details><summary>나머지 질문 ${Q.length - 9}개 보기</summary><ul class="qs">${Q.slice(6, -3).map(qrow).join("")}</ul></details>
<small>많이 겹쳤다고 더 좋은 제품이라는 뜻은 아니에요. 유명해서 자주 나왔을 수도 있어요. AI ${ins.ais.length}곳 중 구글이 2곳(Gemini, 구글 AI 개요), 네이버가 2곳이라 회사로는 4곳이에요. 이름만 조금 다른 코스알엑스 비타민C 23 세럼은 하나로 합쳐 셌어요.</small></section>
<section><h2>AI마다 자주 말한 제품</h2><p class="sub">AI별 상위 3개예요. 크림, 세럼, 베이스는 질문이 6개, 나머지는 5개라 앞의 세 종류가 조금 더 많이 나올 수 있어요.</p><div class="aig">${ins.ais.map((ai) => `<div><h3>${esc(ai)}</h3><ol>${list.filter((c) => P(c).ais[ai]).sort((x, y) => P(y).ais[ai] - P(x).ais[ai] || P(y).total - P(x).total).slice(0, 3).map((c) => `<li>${a(c)}<small>${P(c).ais[ai]}번</small></li>`).join("")}</ol></div>`).join("")}</div></section>
<section><h2>지난주보다 순위가 많이 바뀐 제품</h2><ul class="rank mv">${move.map((c) => `<li>${a(c)}<small>${esc(c.k.tab)} ${P(c).prev}위 → <b>${c.t.rank}위</b></small></li>`).join("")}</ul><small>GenRank의 ${md(ins.weeks.at(-2))} 주와 ${md(ins.weeks.at(-1))} 주 순위예요. 제품마다 4주 동안 나온 답변 수는 상세 화면에 있어요.</small></section>
<section><h2>AI가 자주 말한 성분</h2>${kinds.filter((k) => k.mode !== "company").map((k) => `<h3>${esc(k.tab)} <small>답변 ${k.answers}개 중</small></h3>${bars(ins.kinds[k.key].ingredients, k.answers, 6)}`).join("")}</section>`;
}

export function page({ title, desc, body, week, checked, now, U, css, js, base = "", path = "/", ld = "" }) {
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${base ? `
<link rel="canonical" href="${base}${path}"><meta property="og:type" content="website"><meta property="og:site_name" content="${TITLE}"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${base}${path}"><meta property="og:image" content="${base}/og.png"><meta name="twitter:card" content="summary_large_image">` : `
<meta name="claude:search" content="${esc(desc)} 검색창과 비교 카드가 있는 화장품 비교 페이지.">`}
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.min.css">
<style>${css}</style>${ld}</head><body><a class="skip" href="#main">본문으로 건너뛰기</a><header><a class="logo" href="${U("")}">${TITLE}</a><nav aria-label="주요 화면"><a href="${U("all")}"${now === "all" ? ' aria-current="page"' : ""}>전체 비교</a><a href="${U("ai")}"${now === "ai" ? ' aria-current="page"' : ""}>AI 분석</a></nav></header>
<main id="main">${body}</main><footer class="site"><b>출처: ${ext(GR, "GenRank.com")}</b><p>순위 기준 주: ${date(week)}. 가격 확인일: ${date(checked)}. 가격과 전성분은 GenRank와 별도로 직접 확인했어요.</p></footer><script>${js}</script></body></html>`;
}
