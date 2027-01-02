(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)], norm = (s) => s.toLowerCase().replace(/\s+/g, ""), won = (n) => n.toLocaleString("ko-KR") + "원";
  // 같은 뜻의 다른 말도 찾습니다: "비타민씨"는 비타민C, "섀도우"는 팔레트, "hera"는 헤라. "헤라쿠션"처럼 붙여 쓰면 브랜드와 종류로 나눠 봅니다.
  const SAME = { 비타민씨: "비타민c", 립스틱: "립", 아이섀도우: "팔레트", 아이섀도: "팔레트", 아이쉐도우: "팔레트", 섀도우: "팔레트", 섀도: "팔레트", 쉐도우: "팔레트", 파데: "파운데이션", 눈썹: "브로우", 속눈썹: "마스카라", 쿠션팩트: "쿠션", 히알루론: "히알루론산" };
  const ABC = { hera: "헤라", clio: "클리오", etude: "에뛰드", innisfree: "이니스프리", torriden: "토리든", iope: "아이오페", laneige: "라네즈", sulwhasoo: "설화수", mac: "맥", peripera: "페리페라", tonymoly: "토니모리", benefit: "베네피트", numbuzin: "넘버즈인", skinfood: "스킨푸드", cosrx: "코스알엑스", goodal: "구달", anua: "아누아", abib: "아비브", mediheal: "메디힐", illiyoon: "일리윤", cushion: "쿠션", tint: "틴트", lip: "립", cream: "크림", serum: "세럼", toner: "토너", mascara: "마스카라", eyeliner: "라이너", concealer: "컨실러", foundation: "파운데이션", retinol: "레티놀", ceramide: "세라마이드" };
  const KIND = /^(.{2,})(쿠션|틴트|크림|세럼|토너|립|팔레트|픽서|마스카라|파운데이션|패드|컨실러|펜슬|라이너)$/, LONG = Object.keys(SAME).sort((a, b) => b.length - a.length);
  // "맥"은 한 글자라 셀리맥스에도 걸려서, 브랜드 맥만 찾습니다.
  const hitWord = (text, w) => { const one = ABC[w] || w, k = LONG.find((x) => one.includes(x)); return [one, k && !(SAME[k].startsWith(k) && one.includes(SAME[k])) ? one.replace(k, SAME[k]) : one].some((x) => { if (x === "맥") return text.includes("맥("); if (text.includes(x)) return true; const m = x.match(KIND); return !!m && m[1] !== "아이" && text.includes(m[1]) && text.includes(m[2]); }); };
  const lists = $$("[data-list]").map((root) => {
    const cards = $$(".card", root), fold = root.querySelector(".nofind"), sel = root.querySelector("select"), input = root.querySelector("input[type=search]"), chips = $$("[data-f]", root), cnt = root.querySelector(".cnt"), empty = root.querySelector(".empty");
    let f = "all";
    const num = (c, k, none) => (c.dataset[k] === "" ? none : +c.dataset[k]);
    const by = { rank: (a, b) => a.dataset.rank - b.dataset.rank, price: (a, b) => num(a, "price", Infinity) - num(b, "price", Infinity) || 0, gap: (a, b) => num(b, "gap", -1) - num(a, "gap", -1), agree: (a, b) => b.dataset.agree - a.dataset.agree };
    const apply = () => {
      const words = input ? input.value.toLowerCase().split(/\s+/).filter(Boolean) : [];
      let n = 0, m = 0;
      cards.slice().sort((a, b) => by[sel.value](a, b) || cards.indexOf(a) - cards.indexOf(b)).forEach((c) => {
        const ok = (f === "all" || c.dataset.type === f) && words.every((w) => hitWord(c.dataset.q, norm(w)));
        c.hidden = !ok; if (c.dataset.type === "none") m += ok; else n += ok; c.parentNode.append(c);
      });
      $$("[data-mean]", root).forEach((m) => { m.hidden = m.dataset.mean !== f; }); const kw = root.querySelector(".kw"); if (kw) kw.hidden = f !== "all"; root.dataset.sort = sel.value; cnt.textContent = ({ ingredient: "성분을 확인한 제품 ", ask: "AI 답변에서 발견한 제품 ", ref: "참고만 할 제품 " }[f] || "다이소와 비교한 제품 ") + n + "개" + (sel.value === "price" ? " (가격 미확인은 맨 뒤)" : sel.value === "gap" ? " (차이를 계산할 수 없는 제품은 맨 뒤)" : "");
      if (fold) { fold.hidden = !m; fold.querySelector("summary span").textContent = m; if (words.length && m && !n) fold.open = true; } empty.hidden = n + m > 0; cnt.hidden = !n; chips.forEach((b) => b.setAttribute("aria-pressed", b.dataset.f === f));
    };
    chips.forEach((b) => b.addEventListener("click", () => { f = b.dataset.f; apply(); }));
    sel.addEventListener("change", apply); if (input) input.addEventListener("input", apply);
    root.querySelector("[data-reset]").addEventListener("click", () => { f = "all"; sel.value = "rank"; if (input) input.value = ""; apply(); });
    apply();
    return { root, input, pick: (g) => { f = g; if (input) input.value = ""; apply(); }, set: (q) => { if (input) { input.value = q; f = "all"; apply(); } } };
  });
  const main = lists.find((l) => l.input), q = new URLSearchParams(location.search).get("q");
  if (main && q) main.set(q); const tf = new URLSearchParams(location.search).get("f"); if (main && /^(ingredient|ask|ref)$/.test(tf)) main.pick(tf);
  $$("[data-tf]").forEach((a) => { if (window.__go) a.addEventListener("click", () => main.pick(a.dataset.tf)); else a.href += "?f=" + a.dataset.tf; });

  $$("[data-k]").forEach((b) => b.addEventListener("click", () => main.set(b.dataset.k)));

  // 첫 화면: 질문을 고르면 그 질문에 AI마다 뭐라고 답했는지 바꿔 보여줍니다.
  $$("[data-qt]").forEach((b) => b.addEventListener("click", () => { const box = b.closest("section"); $$("[data-qt]", box).forEach((x) => x.setAttribute("aria-pressed", x === b)); $$("[data-pn]", box).forEach((p) => { p.hidden = p.dataset.pn !== b.dataset.qt; }); }));
  // 분석실: 지금 보고 있는 부분의 탭을 칠합니다.
  const jump = $$(".jump a"); if (jump.length) { const mark = () => { const on = jump.filter((a) => document.getElementById(a.dataset.at).getBoundingClientRect().top < 180).at(-1); jump.forEach((a) => { if (a === on) { if (!a.hasAttribute("aria-current")) { a.setAttribute("aria-current", "true"); const n = a.parentNode; n.scrollLeft = a.offsetLeft - n.offsetLeft - 18; } } else a.removeAttribute("aria-current"); }); }; addEventListener("scroll", mark, { passive: true }); mark(); }
  // 분석실의 네 부분으로 바로 가기
  $$("[data-at]").forEach((a) => { const go = () => document.getElementById(a.dataset.at)?.scrollIntoView(); if (window.__go) a.addEventListener("click", () => setTimeout(go, 80)); else a.href += "#" + a.dataset.at; });

  // 찜: 로그인 없이 이 브라우저에만 저장합니다. 저장이 막혀 있으면 지금 화면에서만 기억합니다.
  const KEY = "daiso-saved"; let kept = {}, canKeep = true;
  try { kept = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { canKeep = false; }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); canKeep = true; } catch { canKeep = false; } };
  const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
  const toast = document.querySelector(".toast"); let hide;
  const tell = (t) => { toast.textContent = t; toast.hidden = false; clearTimeout(hide); hide = setTimeout(() => { toast.hidden = true; }, 2600); };
  const paint = () => {
    const n = Object.keys(kept).length; $$("[data-save]").forEach((b) => { const on = b.dataset.save in kept; b.setAttribute("aria-pressed", on); const s = b.querySelector("span"); if (s) s.textContent = on ? "찜했어요" : "찜하기"; });
    $$(".svn").forEach((s) => { s.textContent = n ? " " + n : ""; });
    $$(".mine").forEach((a) => { a.hidden = !n; a.textContent = "찜한 제품 " + n + "개, 지금 순위 보기"; });
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-save]"); if (!b) return; const id = b.dataset.save;
    if (id in kept) { delete kept[id]; keep(); tell("찜을 풀었어요."); } else { kept[id] = { r: +b.dataset.r, w: b.dataset.w }; keep(); tell(canKeep ? "찜했어요. 위쪽 ‘찜’에서 모아 볼 수 있어요." : "이 브라우저는 저장이 막혀 있어, 화면을 닫으면 찜이 사라져요."); }
    paint(); list();
  });
  const sv = document.querySelector("[data-sv]"), svMsg = document.querySelector("[data-sv-msg]"); let all = window.__idx || null;
  const list = async () => {
    if (!sv) return; sv.textContent = ""; const ids = Object.keys(kept);
    document.querySelector("[data-sv-none]").hidden = ids.length > 0; document.querySelector("[data-sv-more]").hidden = svMsg.hidden = !ids.length; if (!ids.length) return;
    if (!all) { svMsg.textContent = "찜한 제품을 불러오는 중이에요…"; try { const r = await fetch("/search.json", { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw 0; all = await r.json(); } catch { svMsg.textContent = "찜한 제품을 불러오지 못했어요. 찜은 그대로 있어요. "; const b = el("button", "retry", "다시 시도"); b.type = "button"; b.addEventListener("click", list); svMsg.append(b); return; } }
    const have = ids.map((id) => all.find((x) => x.id === id)).filter(Boolean), gone = ids.length - have.length;
    svMsg.textContent = "찜한 제품 " + have.length + "개" + (gone ? ". 다른 " + gone + "개는 이번 순위에 없어요." : ""); sv.textContent = "";
    have.reverse().forEach((x) => {
      const li = el("li"), a = el("a", "ttl", x.n), was = kept[x.id], act = el("div", "act"), off = el("button", "hrt", "빼기"); a.href = x.u;
      li.append(a, el("p", "", x.d ? "다이소: " + x.d + " " + won(x.dp) + (x.g > 0 ? " (" + won(x.g) + " 차이)" : "") : "맞는 다이소 제품을 아직 못 찾았어요"));
      li.append(el("p", "chg", x.r === null ? "지금은 " + x.k + " 20위 밖" : was.w === x.w ? x.k + " AI 추천 " + x.r + "위" : was.r === x.r ? "찜했을 때와 같은 " + x.r + "위" : "찜했을 때 " + was.r + "위 → 지금 " + x.r + "위"));
      if (x.b) { const g = el("a", "buy", x.b.text); g.href = x.b.url; g.target = "_blank"; g.rel = "noopener"; act.append(g); }
      off.type = "button"; off.dataset.save = x.id; off.setAttribute("aria-label", x.n + " 찜 빼기"); act.append(off); li.append(act); sv.append(li);
    });
  };
  paint(); list(); addEventListener("storage", (e) => { if (e.key === KEY) { try { kept = JSON.parse(e.newValue) || {}; } catch { return; } paint(); list(); } });

  $$("form.find").forEach((form) => {
    const input = form.querySelector("input"), live = form.hasAttribute("data-live");
    form.addEventListener("submit", (e) => {
      if (!live) { e.preventDefault(); input.blur(); return; }
      if (window.__go) { e.preventDefault(); main.set(input.value); window.__go("all"); }
    });
    if (!live) return;
    // 추천 검색어 목록은 처음 쓸 때 받아 옵니다. 늦으면 "찾는 중", 실패하면 다시 시도할 수 있게 알려 줍니다.
    const box = form.parentNode.querySelector(".sug"); let idx = window.__idx || null, state = idx ? "ok" : "idle";
    const say = (text, again) => { const p = document.createElement("p"); p.textContent = text; box.append(p); if (again) { const b = document.createElement("button"); b.type = "button"; b.className = "retry"; b.textContent = "다시 시도"; b.addEventListener("click", () => { load(); input.focus(); }); box.append(b); } };
    const load = async () => {
      if (state === "ok" || state === "load") return; state = "load"; show();
      const stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000);
      try { const r = await fetch("/search.json", { signal: stop.signal }); if (!r.ok) throw new Error(r.status); idx = await r.json(); state = "ok"; } catch { state = "fail"; } finally { clearTimeout(t); }
      show();
    };
    const show = () => {
      const w = input.value.toLowerCase().split(/\s+/).filter(Boolean); box.textContent = ""; box.hidden = !w.length; if (!w.length) return;
      if (state === "load") return say("제품을 찾는 중이에요…");
      if (state === "fail") return say(navigator.onLine === false ? "인터넷이 끊겨 제품 목록을 불러오지 못했어요." : "제품 목록을 불러오지 못했어요. 찾기를 누르면 전체 목록에서 찾을 수 있어요.", true);
      if (state === "idle") return load();
      const hit = idx.filter((x) => w.every((y) => hitWord(norm(x.n + x.d + x.k), y))).slice(0, 5);
      if (!hit.length) return say("이름이 맞는 제품이 없어요. 찾기를 누르면 성분과 종류까지 찾아요.");
      hit.forEach((x) => { const a = document.createElement("a"), b = document.createElement("b"), s = document.createElement("small"); a.href = x.u; b.textContent = x.n; s.textContent = x.t + (x.g ? ", " + won(x.g) + " 차이" : ""); a.append(b, s); box.append(a); });
    };
    input.addEventListener("focus", load); input.addEventListener("input", show);
  });

  // 매장 메모: 제품 이름과 가격, 품번을 크게 보여주고 복사합니다.
  const note = document.querySelector(".note"), $ = (s) => note.querySelector(s); let memo = "";
  document.addEventListener("click", (e) => {
    const m = e.target.closest(".memo"); if (!m) return;
    const { n, p, s, t, c, w } = m.dataset, line = [p, s].filter(Boolean).join(", "), no = c ? "품번 " + c : "", hue = w === undefined ? "" : (w ? "이 품번은 ‘" + w + "’ 색이에요. " : "") + "다른 색은 품번이 달라요.";
    $(".nc").textContent = no; $(".nc").hidden = !no; $(".nw").textContent = hue; $(".nw").hidden = !hue;
    $(".nt").textContent = "찾는 제품 (" + t + ")"; $(".nn").textContent = n; $(".np").textContent = line; $(".msg").textContent = "";
    memo = "다이소에서 찾을 제품\n" + n + (line ? "\n" + line : "") + (no ? "\n" + no + (w ? " (" + w + ")" : "") : "") + "\n재고와 가격은 매장마다 다를 수 있어요."; note.showModal();
  });
  $("[data-close]").addEventListener("click", () => note.close()); note.addEventListener("click", (e) => { if (e.target === note) note.close(); });
  $("[data-copy]").addEventListener("click", async () => { try { await navigator.clipboard.writeText(memo); $(".msg").textContent = "복사했어요."; } catch { $(".msg").textContent = "복사하지 못했어요. 이 화면을 캡처해 두세요."; } });

  const net = document.querySelector(".off-line"), check = () => { net.hidden = navigator.onLine !== false; };
  addEventListener("online", check); addEventListener("offline", check); check();
  // 새 주 자료를 받지 못해 오래된 순위를 보여줄 때 알려 줍니다.
  const old = document.querySelector(".old"), days = Math.floor((Date.now() - new Date(old.dataset.week + "T00:00:00+09:00")) / 864e5);
  if (days >= 14) { old.textContent = "새 순위를 아직 받지 못해 " + Math.floor(days / 7) + "주 전 자료를 보여드리고 있어요."; old.hidden = false; }
})();
