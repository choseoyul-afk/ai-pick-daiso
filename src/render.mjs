import { judge, names, statusOf } from "./compare.mjs";

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const won = (n) => Math.round(n).toLocaleString("ko-KR") + "원";
const date = (d) => { const [y, m, dd] = d.split("-").map(Number); return `${y}년 ${m}월 ${dd}일`; };
export const TITLE = "AI 추천템, 다이소에도 있을까?";
// 받침에 맞춰 조사를 붙입니다. 예: josa("토너", "을", "를") → 토너를
export const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const unit = (p) => p.unit || "ml";
const gap = ([a, b], u) => (a < b ? `1${u}로 따지면 다이소가 더 싸지 않아요` : `1${u} 값은 AI 추천템이 ${(a / b).toFixed(1)}배예요`);
const GR = "https://www.genrank.com/ko-kr";

const COLOR = [["#dfeedd", "#a9cfae", "#3f8f5f"], ["#fbdde3", "#eda9b8", "#d9607d"]];
const BOTTLE = "M28 94Q28 80 42 80H78Q92 80 92 94V216Q92 228 80 228H40Q28 228 28 216Z";
const SHAPE = {
  tint: (g, c, d) => `<path d="M42 112H78V214Q78 222 70 222H50Q42 222 42 214Z" fill="${g}"/><rect x="45" y="100" width="30" height="13" fill="${c}"/><path d="M44 34Q44 24 54 24H66Q76 24 76 34V100H44Z" fill="${d}"/>`,
  tube: (g, c, d) => `<path d="M22 14H98C98 80 93 140 89 184Q88 190 82 190H38Q32 190 31 184C27 140 22 80 22 14Z" fill="${g}"/><path d="M21 8H99V24H21Z" fill="${c}"/><path d="M33 190H87V222Q87 228 81 228H39Q33 228 33 222Z" fill="${d}"/>`,
  pump: (g, c, d) => `<path d="M52 34H68V62H52Z" fill="${d}"/><path d="M40 22Q40 16 46 16H72Q78 16 78 22V26H92V33H78V36H40Z" fill="${d}"/><path d="M42 58H78V80H42Z" fill="${d}"/><path d="${BOTTLE}" fill="${g}"/>`,
  dropper: (g, c, d) => `<path d="M50 14Q50 6 60 6Q70 6 70 14V46H50Z" fill="${c}"/><path d="M44 44H76V80H44Z" fill="${d}"/><path d="${BOTTLE}" fill="${g}"/>`,
  pen: (g, c, d) => `<path d="M50 28Q50 20 60 20Q70 20 70 28V104H50Z" fill="${d}"/><path d="M50 104H70V196H50Z" fill="${g}"/><path d="M50 196H70L62 224H58Z" fill="${c}"/>`,
  spray: (g, c, d) => `<path d="M44 22Q44 14 52 14H68Q76 14 76 22V66H44Z" fill="${d}"/><path d="M34 66H86Q92 66 92 74V216Q92 228 80 228H40Q28 228 28 216V74Q28 66 34 66Z" fill="${g}"/>`,
  compact: (g, c, d) => `<circle cx="60" cy="166" r="56" fill="${d}"/><circle cx="60" cy="166" r="49" fill="${g}"/>`,
  palette: (g, c, d) => `<rect x="6" y="118" width="108" height="108" rx="12" fill="${d}"/><rect x="13" y="125" width="94" height="94" rx="7" fill="${g}"/>`,
  jar: (g, c, d) => `<path d="M8 104Q8 96 16 96H104Q112 96 112 104V136H8Z" fill="${d}"/><path d="M12 136H108V206Q108 228 86 228H34Q12 228 12 206Z" fill="${g}"/>`,
};
const LABEL_Y = { pen: 150, spray: 154, compact: 170, palette: 176, tint: 172, tube: 104, pump: 154, dropper: 154, jar: 184 };
const art = (shape, j, label, uid) => {
  const [x, y, d] = COLOR[j], id = `g-${uid}-${j}`, Y = LABEL_Y[shape];
  return `<svg viewBox="0 0 120 240" aria-hidden="true"><defs><linearGradient id="${id}"><stop stop-color="${y}"/><stop offset=".16" stop-color="${x}"/><stop offset=".34" stop-color="#fff"/><stop offset=".62" stop-color="${x}"/><stop offset="1" stop-color="${y}"/></linearGradient></defs><ellipse cx="60" cy="230" rx="46" ry="5" fill="#0002"/>${SHAPE[shape](`url(#${id})`, y, d)}<path d="M51 ${Y - 17}H69" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/><text x="60" y="${Y}" text-anchor="middle" font-size="11" font-weight="700" fill="${d}">${esc(label)}</text></svg>`;
};
const SHAPE_OF = [[/쿠션/, "compact"], [/팔레트/, "palette"], [/픽서|스프레이/, "spray"], [/브로우|라이너|펜슬/, "pen"], [/프라이머/, "tube"], [/파운데이션/, "pump"], [/패드/, "jar"], [/세럼/, "dropper"]];
const shapeOf = (s) => (SHAPE_OF.find(([re]) => re.test(s)) || [0, "tint"])[1];
const bars = (labels, v, f) => labels.map((l, j) => `<div class="bar ${"ab"[j]}"><div><span>${esc(l)}</span><b>${f(v[j])}</b></div><i style="width:${(v[j] / Math.max(...v)) * 100}%"></i></div>`).join("");


const count = (data, st) => data.top.filter((t) => statusOf(t, data) === st).length;
export const headline = (data) => `${data.top.length === 10 ? "TOP 10" : `추천 ${data.top.length}개`} 중 ${data.mode === "company" ? "다이소 대안을" : "같은 성분이"}`;
export const yesCount = (data) => count(data, "yes") + count(data, "alt");
// 제목 둘째 줄: "다이소에도 있는 건 5개" / "찾은 건 8개"
export const tail = (data) => (data.mode === "company" ? "찾은 건" : "다이소에도 있는 건");
const src = (x, data) => `${esc(x.ai)}, <a href="${GR}/q/${x.question}">${esc(data.questions[x.question])}</a> (${date(x.week)} 주)`;

const rank = (t) => `${t.rankLabel || t.rank}위`;
const side = (i, shape, label, who, name, price, uid) => `<span class="${"ab"[i]}"><span class="pic">${art(shape, i, label, uid)}</span><span class="who">${who}</span><span class="nm">${esc(name)}</span><span class="pr">${price ? won(price) : "<small>가격 못 찾음</small>"}</span></span>`;

// 찾은 것: AI 추천템과 다이소 제품을 나란히 보여줍니다.
function pair(t, data, link) {
  const co = data.mode === "company", j = co ? null : judge(t, data.daiso, data.match), d = co ? t.same || t.alt : j.best;
  const why = co ? (t.same ? `<b>같은 회사</b>가 다이소용으로 낸 ${esc(t.type)}` : `회사는 다르지만 <b>AI도 추천한</b> ${esc(t.type)}`)
    : `<b>같은 성분</b> ${j.best.same.map(esc).join(", ")}${t.price / t.ml < j.best.price / j.best.ml ? "<br>용량을 따지면 더 싸지는 않아요" : ""}`;
  return `<a class="pair" href="${link(t.id)}">${side(0, co ? shapeOf(t.type) : t.shape, co ? "AI" : t.brand, `AI 추천 ${rank(t)}`, t.name, t.price, `h${t.id}`)}${side(1, co ? shapeOf(t.type) : d.shape, "다이소", "다이소", d.name, d.price, `h${t.id}`)}<span class="why">${why}</span></a>`;
}

// 못 찾은 것: 이름과 까닭만 짧게 적습니다.
function miss(t, data, link) {
  const st = statusOf(t, data), j = data.mode === "company" ? null : judge(t, data.daiso, data.match);
  const why = st === "no" && !j ? `같은 회사 제품도, AI가 추천한 다이소 ${t.type}도 없어요` : { no: j && `이유 ${j.real.length}개 중 ${j.best.same.length}개만 같아요`, few: "AI가 성분을 거의 말하지 않아 비교하지 못했어요", none: "성분표를 못 찾았어요", dose: "AI가 말한 함량이 다이소 제품에도 그런지 알 수 없어요" }[st];
  return `<a href="${link(t.id)}"><b>${rank(t)}</b><span>${esc(t.name)}<small>${esc(why)}</small></span></a>`;
}

export function home(data, kinds, link, kindLink) {
  const co = data.mode === "company", yes = yesCount(data), ok = (t) => ["yes", "alt"].includes(statusOf(t, data));
  return `<nav class="tabs" aria-label="화장품 종류">${kinds.map((k) => `<a href="${kindLink(k)}"${k.key === data.key ? ' aria-current="page"' : ""}>${esc(k.tab)}</a>`).join("")}</nav>
<section class="first"><p class="kick">AI가 추천한 ${data.noun}</p><h1 class="num">${headline(data)}<br>${tail(data)} <em>${yes}개</em></h1>
<p class="lead">AI 추천템 옆에 대신 볼 만한 다이소 제품을 붙였어요. ${co ? "똑같은 제품이라는 뜻은 아니에요." : "효과가 같다는 뜻은 아니에요."}</p></section>
<section><h2>대신 볼 만한 다이소 제품</h2><div class="pairs">${data.top.filter(ok).map((t) => pair(t, data, link)).join("")}</div></section>
${yes < data.top.length ? `<section><h2>${data.top.length - yes}개는 못 찾았어요</h2><div class="miss">${data.top.filter((t) => !ok(t)).map((t) => miss(t, data, link)).join("")}</div>
<small>순위는 GenRank.com ${esc(data.rankName)} 순위예요.${data.top.some((t) => t.rankLabel) ? " 이름만 조금 다른 같은 제품은 하나로 합쳤어요." : ""}</small></section>` : ""}
${data.direct.length ? `<section><h2>AI가 먼저 다이소 제품을 추천하기도 했어요</h2><div class="says">${data.direct.map((d, i) => `<div class="b"><span class="pic">${art(shapeOf(d.name), 1, "다이소", `d${data.key}${i}`)}</span><div><b>${d.url ? `<a href="${esc(d.url)}">${esc(d.name)}</a>` : esc(d.name)}</b><span class="pr">${won(d.price)}</span><small>AI 답변 ${d.answers}개에 나왔어요<br><a href="${GR}/q/${d.quote.question}">${esc(d.quote.ai)} 답변 보기</a> (${date(d.quote.week)} 주)</small></div></div>`).join("")}</div></section>` : ""}
<section><h2>이렇게 정했어요</h2><p>최근 4주 동안 AI가 ${esc(data.noun)} 질문 ${data.asked}개에 답한 ${data.answers}개를 읽었어요.${co ? "" : " 그 제품을 두고 말한 성분만 고르고, 실제 성분표에도 있는 것만 이유로 셌어요."}</p>
${co ? `<p>${josa(data.noun, "은", "는")} 성분보다 색과 사용감이 중요해서, 같은 회사가 다이소에도 같은 종류를 냈는지 먼저 봤어요.</p><p>다이소 브랜드를 만든 회사는 다이소몰 표시와 기사로 확인했어요. 마스카라는 마스카라끼리, 쿠션은 쿠션끼리처럼 같은 종류일 때만 셌어요. ${data.group}는 같은 아모레퍼시픽 그룹이지만 다른 브랜드라서 “같은 회사”로 세지 않았어요.</p><p>“AI가 추천”은 회사가 달라요. 같은 4주 동안 AI가 ${esc(data.noun)} 질문에 답하며 이름을 말한 다이소 제품만 골랐어요.</p>` : `<p>성분 이유가 2개 이상, 그리고 절반 이상 다이소 ${data.noun} 하나에도 있으면 “있음”이에요.${data.top.some((t) => t.unit === "매") ? " 토너는 토너끼리, 패드는 패드끼리 비교했어요." : ""} “촉촉해요” 같은 사용감은 성분표로 확인할 수 없어 계산에서 뺐어요. 거의 모든 제품에 든 글리세린도 뺐어요.</p><p>AI가 말한 성분 이유가 2개 미만이거나 함량을 이유로 든 제품은 판정하지 않았어요.</p>`}</section>`;
}

const quotes = (t, data) => `<section><p class="who2">AI가 한 말</p><h2>AI는 이래서 꼽았어요</h2>${t.quotes.map((x) => `<blockquote>“${esc(x.text)}”<small>${src(x, data)}</small></blockquote>`).join("")}
${t.feel ? `<p>성분 말고 꼽은 이유: ${t.feel.map(esc).join(", ")}</p>` : ""}<small>AI 답변 출처: <a href="${GR}/c/${data.category}">GenRank.com</a>. 따옴표 안은 AI가 쓴 글 그대로이고, 사실인지는 따로 확인해야 해요.</small></section>`;
const back = (data, homeLink) => `<a class="back" href="${homeLink}">← ${data.tab} 순위 보기</a>`;

function detailCompany(t, data, homeLink) {
  const s = t.same, al = t.alt, d = s || al;
  return `<section class="first">${back(data, homeLink)}<p class="kick">AI 추천 ${t.rank}위, ${esc(t.name)}</p><h1>${s ? `같은 회사가 다이소에도 ${josa(t.type, "을", "를")} 냈어요` : al ? `같은 회사 제품은 없지만, AI가 추천한 다이소 ${josa(t.type, "이", "가")} 있어요` : `다이소에서 같은 회사 ${josa(t.type, "을", "를")} 못 찾았어요`}</h1>
${d ? `<div class="goods">${[{ who: `AI 추천 ${t.rank}위`, label: t.company, name: t.name, price: t.price, sub: [t.size, t.priceNote] }, { who: "다이소", label: s ? s.brand : "다이소", name: d.name, price: d.price, sub: [d.size] }].map((p, i) => `<div class="${"ab"[i]}"><span class="pic">${art(shapeOf(t.type), i, p.label, t.id)}</span><span class="who">${p.who}</span><span class="nm">${esc(p.name)}</span><span class="pr">${p.price ? won(p.price) : "가격 확인 중"}</span><small>${p.sub.filter(Boolean).map(esc).join(", ")}</small></div>`).join("")}</div>` : t.price ? `<p class="lead">${won(t.price)}, ${esc(t.size)} (${esc(t.priceNote)})</p>` : ""}</section>
${quotes(t, data)}
${!s && al ? `<section><p class="who2">AI가 한 말</p><h2>이 다이소 제품도 AI가 말했어요</h2><blockquote>“${esc(al.quote.text)}”<small>${src(al.quote, data)}</small></blockquote><small>${esc(data.noun)} 답변 ${data.answers}개 중 ${al.answers}개에 나왔어요 (${al.ais.map(esc).join(", ")})</small></section>` : ""}
<section><p class="who2">우리가 확인한 것</p>${s ? `<h2>왜 같은 회사인가요</h2><p>${esc(s.proof)} <a href="${esc(s.proofUrl)}">확인한 곳</a></p><p>회사가 같아도 색, 지속력, 성분은 다를 수 있어요. 매장에서 먼저 확인해 보세요.</p>` : `<h2>찾아본 범위</h2><p>다이소에서 ${esc(josa(t.company, "이", "가"))} 낸 ${esc(josa(t.type, "을", "를"))} 찾지 못했어요. ${esc(t.near || "")} 새로 나왔을 수도 있어요.</p>${al ? `<p>${esc(josa(al.name, "은", "는"))} 회사가 다른 제품이에요. 같은 종류라는 것과 가격만 확인했고, ${esc(t.name)}처럼 표현되는지는 비교하지 않았어요.${al.note ? ` ${esc(al.note)}` : ""}</p>` : ""}`}
${d ? `<div class="buy" style="margin-top:16px">${t.url ? `<a class="a" href="${esc(t.url)}">${esc(t.name)}<span>제품 보기</span></a>` : ""}<a class="b" href="${esc(d.url)}">${esc(d.name)}<span>다이소 제품 정보 보기</span></a></div>` : ""}<small>가격은 ${date(data.checked)}에 확인했어요. 제품 그림은 실제 용기와 달라요.</small></section>`;
}

export function detail(t, data, homeLink) {
  if (data.mode === "company") return detailCompany(t, data, homeLink);
  const daiso = data.daiso.filter((d) => unit(d) === unit(t)), N = unit(t) === "매" ? "패드" : data.noun, Nul = josa(N, "을", "를");
  const j = judge(t, daiso, data.match), b = j.best, dose = j.status === "dose", ok = j.status === "yes" || dose;
  const m = [t.price / t.ml, b.price / b.ml];
  const head = j.status === "none" ? "성분표를 찾지 못해 판정하지 않았어요" : dose ? `같은 성분은 있지만 AI가 꼽은 ${t.dose}% 함량은 확인할 수 없어요` : ok ? `AI가 꼽은 성분 이유 ${j.real.length}개 중 ${b.same.length}개가 다이소에도 있어요` : j.status === "no" ? `충분히 겹치는 다이소 ${Nul} 못 찾았어요` : j.real.length ? "AI가 말한 성분이 하나뿐이라 판단하기 어려워요" : j.missing.length ? `AI가 말한 ${j.missing.map(esc).join(", ")}이 성분표에는 없어요` : "AI가 성분을 이유로 말하지 않았어요";
  const full = (p, o) => p.ingredients.map((x) => (o.includes(x) ? `<mark>${esc(x)}</mark>` : esc(x))).join(", ");
  return `<section class="first">${back(data, homeLink)}<p class="kick">AI 추천 ${t.rank}위, ${esc(t.name)}</p><h1>${head}</h1>
${ok ? `<div class="goods">${[t, b].map((p, i) => `<div class="${"ab"[i]}"><span class="pic">${art(p.shape, i, i ? "다이소" : t.brand, t.id)}</span><span class="who">${i ? "다이소" : `AI 추천 ${t.rank}위`}</span><span class="nm">${esc(p.name)}</span><span class="pr">${won(p.price)}</span><small>${p.ml}${unit(p)}${i ? "" : `, ${esc(t.priceNote)}`}</small></div>`).join("")}</div>` : `<p class="lead">${t.price ? `${won(t.price)}, ${t.ml}${unit(t)} (${esc(t.priceNote)})` : "가격 확인 중"}</p>`}</section>
${quotes(t, data)}
<section><p class="who2">우리가 확인한 것</p><h2>${j.status === "none" ? "아직 확인하지 못했어요" : j.real.length ? "그 성분이 다이소에도 있을까" : "성분표로 확인할 이유가 없어요"}</h2>
${j.real.length ? `<ul class="keys">${j.real.map((r) => { const y = b.same.includes(r); return `<li${y ? "" : ' class="no"'}><span>${esc(r)}${y ? `<small>${esc(b.name)}: ${names(b, data.match[r]).slice(0, 3).map(esc).join(", ")}</small>` : ""}</span><b>${y ? "있음" : "없음"}</b></li>`; }).join("")}</ul>` : j.status === "none" ? `<p>AI는 ${t.reasons.map(esc).join(", ")} 성분을 이유로 들었지만, 공개된 전성분을 찾지 못했어요. 확인하지 않은 성분은 있다고 적지 않아요.</p>` : `<p>AI가 말한 이유가 성분표에서 확인되지 않아, 다이소 ${josa(N, "과", "와")} 비교하지 않았어요.</p>`}
${j.missing.length && j.status !== "none" ? `<p style="margin-top:16px"><b>AI는 말했지만 이 제품 성분표에는 없는 것:</b> ${j.missing.map(esc).join(", ")}. 계산에서 뺐어요.</p>` : ""}
${j.status === "few" && j.real.length ? `<p style="margin-top:16px">${esc(j.real[0])} 하나만으로는 비슷하다고 말하기 어려워 판정하지 않았어요. 이유가 2개 이상이어야 비교해요.</p>` : ""}
${j.status === "no" ? `<p style="margin-top:16px">가장 많이 겹친 건 ${esc(b.name)}이고 ${b.same.length}개였어요. 이유가 2개 이상, 절반 이상 겹쳐야 “있음”으로 세요.</p>` : ""}
${dose ? `<p style="margin-top:16px">AI는 비타민C가 ${t.dose}%나 들어 있다는 점을 이유로 들었어요. 다이소 제품에도 비타민C 성분은 있지만 얼마나 들었는지 성분표로는 알 수 없어서, “있음”으로 세지 않았어요.</p>` : ""}
${t.note ? `<small>${esc(t.note)}</small>` : ""}</section>
${ok ? `<section><h2>${gap(m, unit(t))}</h2>${m.map((v, i) => `<div class="bar ${"ab"[i]}"><div><span>${esc([t, b][i].name)}</span><b>${won(v)}</b></div><i style="width:${(v / Math.max(...m)) * 100}%"></i></div>`).join("")}<small>${esc(t.priceNote)} 기준이에요. ${date(data.checked)}에 확인했고, 행사 때는 달라질 수 있어요.</small></section>
<section><h2>다른 다이소 ${josa(N, "은", "는")}</h2><ol class="cand">${j.list.slice(0, 4).map((p, i) => `<li><b>${i + 1}</b><span>${esc(p.name)}</span><span>${j.real.length}개 중 ${p.same.length}개</span></li>`).join("")}</ol><small>다이소 ${N} ${daiso.length}개를 비교했어요. 다이소 ${Nul} 전부 본 것은 아니에요.</small>
${t.partial ? "" : `<details><summary>전성분 나란히 보기</summary><p><b>${esc(t.name)}</b><br>${full(t, b.ingredients)}</p><p><b>${esc(b.name)}</b><br>${full(b, t.ingredients)}</p></details>`}</section>` : ""}
<section><h2>사기 전에 알아둘 것</h2><p>같은 성분이 들어 있다는 뜻이지 효과가 같다는 뜻이 아니에요. 성분표에는 들어간 양이 나오지 않아요. 처음 쓰는 제품은 팔 안쪽에 먼저 발라 보세요.${j.real.includes("레티놀") ? " 레티놀은 따갑거나 붉어질 수 있어 밤에 조금씩 시작하고, 임신 중이거나 준비 중이면 쓰기 전에 의사와 상의하세요." : ""}</p>
<div class="buy" style="margin-top:16px"><a class="a" href="${esc(t.url)}">${esc(t.name)}<span>${j.status === "none" ? "AI 답변 보기" : "제품 보기"}</span></a>${ok ? `<a class="b" href="${esc(b.url)}">${esc(b.name)}<span>다이소 제품 정보 보기</span></a>` : ""}</div>
<small>${j.status === "none" ? "제품 그림은 실제 용기와 달라요." : `전성분 출처: <a href="${esc(t.ingredientSource)}">${esc(t.name)}</a>${ok ? `, <a href="${esc(b.ingredientSource)}">${esc(b.name)}</a>` : ""}. 리뉴얼될 수 있으니 용기 뒷면을 확인하세요. 제품 그림은 실제 용기와 달라요.`}</small></section>`;
}

const foot = (week) => `<footer><b>출처: <a href="${GR}">GenRank.com</a></b><p>AI 답변 기준 주: ${date(week)}. 가격과 전성분은 따로 확인했어요.</p></footer>`;

export function page({ title, desc, body, week, homeLink, css, base = "", path = "/", ld = "", script = "", sub = "" }) {
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${base ? `
<link rel="canonical" href="${base}${path}"><meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${base}${path}"><meta property="og:image" content="${base}/og.png"><meta name="twitter:card" content="summary_large_image">` : `
<meta name="claude:search" content="${esc(desc)} 흰 바탕에 상품 카드를 놓은 뷰티 쇼핑앱 느낌의 성분 비교 페이지.">`}
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.min.css">
<style>${css}</style>${ld}</head><body><div class="top"><a href="${homeLink}"><b>${TITLE}</b><span>${esc(sub)}</span></a></div>
<main>${body}</main>${foot(week)}${script}</body></html>`;
}
