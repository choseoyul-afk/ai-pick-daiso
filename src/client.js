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
    const box = form.parentNode.querySelector(".sug"), idx = JSON.parse(form.parentNode.querySelector(".idx").textContent);
    input.addEventListener("input", () => {
      const w = input.value.toLowerCase().split(/\s+/).filter(Boolean); box.textContent = ""; box.hidden = !w.length; if (!w.length) return;
      const hit = idx.filter((x) => w.every((y) => norm(x.n + x.d).includes(y))).slice(0, 5);
      if (!hit.length) { const p = document.createElement("p"); p.textContent = "이름이 맞는 제품이 없어요. 찾기를 누르면 성분과 종류까지 찾아요."; box.append(p); return; }
      hit.forEach((x) => { const a = document.createElement("a"), b = document.createElement("b"), s = document.createElement("small"); a.href = x.u; b.textContent = x.n; s.textContent = x.t + (x.g ? ", " + won(x.g) + " 차이" : ""); a.append(b, s); box.append(a); });
    });
  });
})();
