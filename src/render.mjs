import { judge, names } from "./compare.mjs";

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const won = (n) => Math.round(n).toLocaleString("ko-KR") + "원";
const date = (d) => { const [y, m, dd] = d.split("-").map(Number); return `${y}년 ${m}월 ${dd}일`; };
export const TITLE = "AI 추천템, 다이소로";
const gap = ([a, b]) => (a < b ? "1ml로 따지면 다이소가 더 싸지 않아요" : `1ml 값은 AI 추천템이 ${(a / b).toFixed(1)}배예요`);
const GR = "https://www.genrank.com/ko-kr";

const COLOR = [["#dfeedd", "#a9cfae", "#3f8f5f"], ["#fbdde3", "#eda9b8", "#d9607d"]];
const BOTTLE = "M28 94Q28 80 42 80H78Q92 80 92 94V216Q92 228 80 228H40Q28 228 28 216Z";
const SHAPE = {
  tube: (g, c, d) => `<path d="M22 14H98C98 80 93 140 89 184Q88 190 82 190H38Q32 190 31 184C27 140 22 80 22 14Z" fill="${g}"/><path d="M21 8H99V24H21Z" fill="${c}"/><path d="M33 190H87V222Q87 228 81 228H39Q33 228 33 222Z" fill="${d}"/>`,
  pump: (g, c, d) => `<path d="M52 34H68V62H52Z" fill="${d}"/><path d="M40 22Q40 16 46 16H72Q78 16 78 22V26H92V33H78V36H40Z" fill="${d}"/><path d="M42 58H78V80H42Z" fill="${d}"/><path d="${BOTTLE}" fill="${g}"/>`,
  dropper: (g, c, d) => `<path d="M50 14Q50 6 60 6Q70 6 70 14V46H50Z" fill="${c}"/><path d="M44 44H76V80H44Z" fill="${d}"/><path d="${BOTTLE}" fill="${g}"/>`,
  jar: (g, c, d) => `<path d="M8 104Q8 96 16 96H104Q112 96 112 104V136H8Z" fill="${d}"/><path d="M12 136H108V206Q108 228 86 228H34Q12 228 12 206Z" fill="${g}"/>`,
};
const LABEL_Y = { tube: 104, pump: 154, dropper: 154, jar: 184 };
const art = (shape, j, label, uid) => {
  const [x, y, d] = COLOR[j], id = `g-${uid}-${j}`, Y = LABEL_Y[shape];
  return `<svg viewBox="0 0 120 240" aria-hidden="true"><defs><linearGradient id="${id}"><stop stop-color="${y}"/><stop offset=".16" stop-color="${x}"/><stop offset=".34" stop-color="#fff"/><stop offset=".62" stop-color="${x}"/><stop offset="1" stop-color="${y}"/></linearGradient></defs><ellipse cx="60" cy="230" rx="46" ry="5" fill="#0002"/>${SHAPE[shape](`url(#${id})`, y, d)}<path d="M51 ${Y - 17}H69" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/><text x="60" y="${Y}" text-anchor="middle" font-size="11" font-weight="700" fill="${d}">${esc(label)}</text></svg>`;
};
const bars = (labels, v, f) => labels.map((l, j) => `<div class="bar ${"ab"[j]}"><div><span>${esc(l)}</span><b>${f(v[j])}</b></div><i style="width:${(v[j] / Math.max(...v)) * 100}%"></i></div>`).join("");


export function home(data, daiso, link) {
  const rows = data.top.map((t) => ({ t, j: judge(t, daiso, data.match) })), yes = rows.filter((r) => r.j.status === "yes").length, few = rows.filter((r) => r.j.status === "few").length;
  return `<section class="first"><p class="kick">AI가 추천한 크림</p><h1 class="num">TOP 10 중 같은 성분이<br>다이소에도 있는 건 <em>${yes}개</em></h1>
<p class="lead">AI가 그 크림을 꼽은 이유를 성분으로 찾아, 다이소 크림 ${daiso.length}개와 비교했어요. 효과가 같다는 뜻은 아니에요.</p></section>
<section><div class="leg"><span>초록색: 다이소에도 있는 성분</span><span>회색: 다이소에 없거나 비교하지 않은 성분</span></div><div class="lst">${rows.map(({ t, j }) => `<a href="${link(t.id)}"><span class="r">${t.rank}</span><span class="n">${esc(t.name)}</span><span class="p">${won(t.price)}</span>
<span class="why" aria-label="AI가 꼽은 성분 이유">${j.real.length ? j.real.map((r) => `<i${j.status !== "few" && j.best.same.includes(r) ? ' class="on"' : ""}>${esc(r)}</i>`).join("") : "<i>성분 이유 없음</i>"}</span>
${j.status === "yes" ? `<span class="to"><span>${esc(j.best.name)}<br>${won(j.best.price)}${t.price / t.ml < j.best.price / j.best.ml ? "<small>용량을 따지면 더 싸지 않아요</small>" : ""}</span><b>이유 ${j.real.length}개 중 ${j.best.same.length}개</b></span>` : `<span class="to off"><span>${j.status === "no" ? "대안 없음" : "판단할 이유 부족"}</span><span>${j.status === "no" ? `이유 ${j.real.length}개 중 ${j.best.same.length}개` : `성분 이유 ${j.real.length}개`}</span></span>`}</a>`).join("")}</div>
<small>순위는 GenRank.com 크림 및 로션 순위예요. AI가 말한 성분 이유가 2개 미만인 ${few}개는 판정하지 않았어요.</small></section>
<section><h2>이렇게 정했어요</h2><p>최근 4주 동안 AI 6종이 크림 질문 6개에 답한 ${data.answers}개를 읽고, 그 제품을 두고 말한 성분만 골랐어요. 실제 성분표에도 있는 것만 이유로 셌어요.</p>
<p>성분 이유의 절반 이상이 다이소 크림에도 있으면 “있음”이에요. “촉촉해요” 같은 사용감은 성분표로 확인할 수 없어 계산에서 뺐어요. 거의 모든 크림에 든 글리세린도 뺐어요.</p></section>`;
}

export function detail(t, data, daiso, homeLink) {
  const j = judge(t, daiso, data.match), b = j.best, ok = j.status === "yes";
  const q = (s) => `${GR}/q/${s}`, m = [t.price / t.ml, b.price / b.ml];
  const head = ok ? `AI가 꼽은 성분 이유 ${j.real.length}개 중 ${b.same.length}개가 다이소에도 있어요` : j.status === "no" ? "절반 이상 겹치는 다이소 크림을 못 찾았어요" : j.real.length ? "AI가 말한 성분이 하나뿐이라 판단하기 어려워요" : j.missing.length ? `AI가 말한 ${j.missing.map(esc).join(", ")}이 성분표에는 없어요` : "AI가 성분을 이유로 말하지 않았어요";
  const full = (p, o) => p.ingredients.map((x) => (o.includes(x) ? `<mark>${esc(x)}</mark>` : esc(x))).join(", ");
  return `<section class="first"><a class="back" href="${homeLink}">← TOP 10 보기</a><p class="kick">AI 추천 ${t.rank}위, ${esc(t.name)}</p><h1>${head}</h1>
${ok ? `<div class="goods">${[t, b].map((p, i) => `<div class="${"ab"[i]}"><span class="pic">${art(p.shape, i, i ? "다이소" : t.brand, t.id)}</span><span class="who">${i ? "다이소" : `AI 추천 ${t.rank}위`}</span><span class="nm">${esc(p.name)}</span><span class="pr">${won(p.price)}</span><small>${p.ml}ml${i ? "" : `, ${esc(t.priceNote)}`}</small></div>`).join("")}</div>` : `<p class="lead">${won(t.price)}, ${t.ml}ml (${esc(t.priceNote)})</p>`}</section>
<section><p class="who2">AI가 한 말</p><h2>AI는 이래서 꼽았어요</h2>${t.quotes.map((x) => `<blockquote>“${esc(x.text)}”<small>${esc(x.ai)}, <a href="${q(x.question)}">${esc(data.questions[x.question])}</a> (${date(x.week)} 주)</small></blockquote>`).join("")}
<p>성분 말고 꼽은 이유: ${t.feel.map(esc).join(", ")}</p><small>AI 답변 출처: <a href="${GR}/c/${data.category}">GenRank.com</a>. 따옴표 안은 AI가 쓴 글 그대로이고, 사실인지는 따로 확인해야 해요.</small></section>
<section><p class="who2">우리가 확인한 것</p><h2>${j.real.length ? "그 성분이 다이소에도 있을까" : "성분표로 확인할 이유가 없어요"}</h2>
${j.real.length ? `<ul class="keys">${j.real.map((r) => { const y = b.same.includes(r); return `<li${y ? "" : ' class="no"'}><span>${esc(r)}${y ? `<small>${esc(b.name)}: ${names(b, data.match[r]).slice(0, 3).map(esc).join(", ")}</small>` : ""}</span><b>${y ? "있음" : "없음"}</b></li>`; }).join("")}</ul>` : "<p>AI가 말한 이유가 성분표에서 확인되지 않아, 다이소 크림과 비교하지 않았어요.</p>"}
${j.missing.length ? `<p style="margin-top:16px"><b>AI는 말했지만 이 제품 성분표에는 없는 것:</b> ${j.missing.map(esc).join(", ")}. 계산에서 뺐어요.</p>` : ""}
${j.status === "few" && j.real.length ? `<p style="margin-top:16px">${esc(j.real[0])} 하나로는 비슷하다고 말하기 어려워 판정하지 않았어요. 이유가 2개 이상이어야 비교해요.</p>` : ""}
${t.note ? `<small>${esc(t.note)}</small>` : ""}</section>
${ok ? `<section><h2>${gap(m)}</h2>${m.map((v, i) => `<div class="bar ${"ab"[i]}"><div><span>${esc([t, b][i].name)}</span><b>${won(v)}</b></div><i style="width:${(v / Math.max(...m)) * 100}%"></i></div>`).join("")}<small>${esc(t.priceNote)} 기준이에요. ${date(data.checked)}에 확인했고, 행사 때는 달라질 수 있어요.</small></section>
<section><h2>다른 다이소 크림은</h2><ol class="cand">${j.list.slice(0, 4).map((p, i) => `<li><b>${i + 1}</b><span>${esc(p.name)}</span><span>${j.real.length}개 중 ${p.same.length}개</span></li>`).join("")}</ol><small>다이소 크림 ${daiso.length}개를 비교했어요. 다이소 크림을 전부 본 것은 아니에요.</small>
${t.partial ? "" : `<details><summary>전성분 나란히 보기</summary><p><b>${esc(t.name)}</b><br>${full(t, b.ingredients)}</p><p><b>${esc(b.name)}</b><br>${full(b, t.ingredients)}</p></details>`}</section>` : ""}
<section><h2>사기 전에 알아둘 것</h2><p>같은 성분이 들어 있다는 뜻이지 효과가 같다는 뜻이 아니에요. 성분표에는 들어간 양이 나오지 않아요. 처음 쓰는 크림은 팔 안쪽에 먼저 발라 보세요.</p>
<div class="buy" style="margin-top:16px"><a class="a" href="${esc(t.url)}">${esc(t.name)}<span>제품 보기</span></a>${ok ? `<a class="b" href="${esc(b.url)}">${esc(b.name)}<span>다이소 제품 정보 보기</span></a>` : ""}</div>
<small>전성분 출처: <a href="${esc(t.ingredientSource)}">${esc(t.name)}</a>${ok ? `, <a href="${esc(b.ingredientSource)}">${esc(b.name)}</a>` : ""}. 리뉴얼될 수 있으니 용기 뒷면을 확인하세요. 제품 그림은 실제 용기와 달라요.</small></section>`;
}

const foot = (week) => `<footer><b>출처: <a href="${GR}">GenRank.com</a></b><p>AI 답변 기준 주: ${date(week)}. 가격과 전성분은 따로 확인했어요.</p></footer>`;

export function page({ title, desc, body, week, homeLink, css, base = "", path = "/", ld = "", script = "" }) {
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${base ? `
<link rel="canonical" href="${base}${path}"><meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${base}${path}"><meta property="og:image" content="${base}/og.png"><meta name="twitter:card" content="summary_large_image">` : `
<meta name="claude:search" content="${esc(desc)} 흰 바탕에 상품 카드를 놓은 뷰티 쇼핑앱 느낌의 성분 비교 페이지.">`}
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.min.css">
<style>${css}</style>${ld}</head><body><div class="top"><a href="${homeLink}">${TITLE}</a></div>
<main>${body}</main>${foot(week)}${script}</body></html>`;
}
