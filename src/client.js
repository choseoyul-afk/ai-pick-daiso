(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)], norm = (s) => s.toLowerCase().replace(/\s+/g, ""), won = (n) => n.toLocaleString("ko-KR") + "원";
  const lists = $$("[data-list]").map((root) => {
    const cards = $$(".card", root), fold = root.querySelector(".nofind"), sel = root.querySelector("select"), input = root.querySelector("input[type=search]"), chips = $$("[data-f]", root), cnt = root.querySelector(".cnt"), empty = root.querySelector(".empty");
    let f = "all";
    const num = (c, k, none) => (c.dataset[k] === "" ? none : +c.dataset[k]);
    const by = { rank: (a, b) => a.dataset.rank - b.dataset.rank, price: (a, b) => num(a, "price", Infinity) - num(b, "price", Infinity) || 0, gap: (a, b) => num(b, "gap", -1) - num(a, "gap", -1), agree: (a, b) => b.dataset.agree - a.dataset.agree };
    const apply = () => {
      const words = input ? input.value.toLowerCase().split(/\s+/).filter(Boolean) : [];
      let n = 0, m = 0;
      cards.slice().sort((a, b) => by[sel.value](a, b) || cards.indexOf(a) - cards.indexOf(b)).forEach((c) => {
        const ok = (f === "all" || c.dataset.type === f) && words.every((w) => c.dataset.q.includes(norm(w)));
        c.hidden = !ok; if (c.dataset.type === "none") m += ok; else n += ok; c.parentNode.append(c);
      });
      cnt.textContent = n + "개" + (sel.value === "price" ? " (가격 미확인은 맨 뒤)" : sel.value === "gap" ? " (차이를 계산할 수 없는 제품은 맨 뒤)" : "");
      if (fold) { fold.hidden = !m; fold.querySelector("summary span").textContent = m; if (words.length && m && !n) fold.open = true; } empty.hidden = n + m > 0; cnt.hidden = !n && m > 0; chips.forEach((b) => b.setAttribute("aria-pressed", b.dataset.f === f));
    };
    chips.forEach((b) => b.addEventListener("click", () => { f = b.dataset.f; apply(); }));
    sel.addEventListener("change", apply); if (input) input.addEventListener("input", apply);
    root.querySelector("[data-reset]").addEventListener("click", () => { f = "all"; sel.value = "rank"; if (input) input.value = ""; apply(); });
    apply();
    return { root, input, set: (q) => { if (input) { input.value = q; f = "all"; apply(); } } };
  });
  const main = lists.find((l) => l.input), q = new URLSearchParams(location.search).get("q");
  if (main && q) main.set(q);

  // 미리보기에서는 주소에 검색어를 붙일 수 없어 직접 넣어 줍니다.
  $$("[data-k]").forEach((a) => a.addEventListener("click", () => { if (window.__go) main.set(a.dataset.k); }));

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
      const hit = idx.filter((x) => w.every((y) => norm(x.n + x.d).includes(y))).slice(0, 5);
      if (!hit.length) return say("이름이 맞는 제품이 없어요. 찾기를 누르면 성분과 종류까지 찾아요.");
      hit.forEach((x) => { const a = document.createElement("a"), b = document.createElement("b"), s = document.createElement("small"); a.href = x.u; b.textContent = x.n; s.textContent = x.t + (x.g ? ", " + won(x.g) + " 차이" : ""); a.append(b, s); box.append(a); });
    };
    input.addEventListener("focus", load); input.addEventListener("input", show);
  });

  // 매장 메모: 제품 이름과 가격을 크게 보여주고 복사합니다.
  const note = document.querySelector(".note"), $ = (s) => note.querySelector(s); let memo = "";
  document.addEventListener("click", (e) => {
    const m = e.target.closest(".memo"); if (!m) return;
    const { n, p, s, t } = m.dataset, line = [p, s].filter(Boolean).join(", ");
    $(".nt").textContent = "찾는 제품 (" + t + ")"; $(".nn").textContent = n; $(".np").textContent = line; $(".msg").textContent = "";
    memo = "다이소에서 찾을 제품\n" + n + (line ? "\n" + line : "") + "\n재고와 가격은 매장마다 다를 수 있어요."; note.showModal();
  });
  $("[data-close]").addEventListener("click", () => note.close()); note.addEventListener("click", (e) => { if (e.target === note) note.close(); });
  $("[data-copy]").addEventListener("click", async () => { try { await navigator.clipboard.writeText(memo); $(".msg").textContent = "복사했어요."; } catch { $(".msg").textContent = "복사하지 못했어요. 이 화면을 캡처해 두세요."; } });

  const net = document.querySelector(".off-line"), check = () => { net.hidden = navigator.onLine !== false; };
  addEventListener("online", check); addEventListener("offline", check); check();
  // 새 주 자료를 받지 못해 오래된 순위를 보여줄 때 알려 줍니다.
  const old = document.querySelector(".old"), days = Math.floor((Date.now() - new Date(old.dataset.week + "T00:00:00+09:00")) / 864e5);
  if (days >= 14) { old.textContent = "새 순위를 아직 받지 못해 " + Math.floor(days / 7) + "주 전 자료를 보여드리고 있어요."; old.hidden = false; }
})();
