/* Načas · app motion (Material 3 transition patterns, Linear timing, Apple calm).
   Look and motion only: nothing here changes what a control does, what is rendered or when.
   Runs inside the core block, after every other layer, so it sees animateAppView and renderView.
   Web Animations only, transform and opacity only; tokens mirror work/app-motion.css.
   - fade-through: a new screen replaces the old one (sidebar sections, tabs that are not siblings)
   - container transform: an invoice row grows into its detail
   - shared axis X: settings tabs, which are siblings in a fixed order
   - fade: filtered list content swaps in place */
(() => {
  if (typeof animateAppView !== "function" || typeof state === "undefined") return;
  const M = {
    short: 150, medium: 250, long: 300,
    standard: "cubic-bezier(.2,0,0,1)",
    decel: "cubic-bezier(.05,.7,.1,1)",   /* emphasized decelerate: things arriving */
    accel: "cubic-bezier(.3,0,.8,.15)"    /* emphasized accelerate: things leaving */
  };
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const run = (el, frames, opts) => {
    if (!el || typeof el.animate !== "function") return null;
    el.getAnimations?.().forEach(a => a.id === "nc-motion" && a.cancel());
    const a = el.animate(frames, { fill: "backwards", ...opts });
    a.id = "nc-motion";
    return a;
  };

  /* Where the last open came from: the row the user picked, for the container transform. */
  let origin = null;
  document.addEventListener("click", e => {
    const hit = e.target.closest?.("[data-open-invoice]");
    if (!hit || !hit.closest("#app")) return;
    const box = (hit.closest("tr,li,.nc-row") || hit).getBoundingClientRect();
    origin = { box, at: performance.now() };
  }, true);
  let back = false;
  document.addEventListener("click", e => { if (e.target.closest?.("#app [data-back-invoices],#app [data-back]")) back = true; }, true);

  /* Only a real change of screen moves. Re-renders of the same screen (sync, locale, totals) stay still. */
  let lastTitle = null;
  const titleOf = page => (page.querySelector(".page-intro h1,.nc-head h1,.nc-head h2,h1")?.textContent || "").trim() + "|" + (page.dataset.kind || "");

  animateAppView = function () {
    const page = $(".app .page");
    if (!page) return;
    const title = titleOf(page);
    const changed = title !== lastTitle;
    lastTitle = title;
    const from = origin && performance.now() - origin.at < 900 ? origin.box : null;
    const goingBack = back;
    origin = null; back = false;
    if (!changed) return;
    if (still()) { run(page, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "linear" }); return; }
    /* iPhone: a pushed detail slides in from the right and back from the left, like a navigation stack (SPEC A3). */
    const phone = document.documentElement.classList.contains("native-ios") && innerWidth < 960;
    if (phone && (from || goingBack)) {
      const dir = from ? 1 : -1;
      run(page, [{ opacity: .4, transform: `translateX(${dir * 30}%)` }, { opacity: 1, transform: "none" }], { duration: 350, easing: "cubic-bezier(.32,.72,0,1)" });
      return;
    }
    if (from) return containerTransform(page, from);
    /* fade-through: the new screen arrives from 98 %, no travel. */
    run(page, [{ opacity: 0, transform: "scale(.985)" }, { opacity: 1, transform: "none" }], { duration: M.medium, easing: M.decel, delay: 30 });
  };

  /* The row's box grows into the page's box; the detail content fades in once the box is mostly open.
     A plain surface carries the shape, so text is never stretched. */
  function containerTransform(page, from) {
    const to = page.getBoundingClientRect();
    if (!to.width || !to.height || !from.width) {
      run(page, [{ opacity: 0 }, { opacity: 1 }], { duration: M.medium, easing: M.decel });
      return;
    }
    const shape = document.createElement("div");
    shape.className = "nc-morph";
    shape.setAttribute("aria-hidden", "true");
    Object.assign(shape.style, { left: to.left + "px", top: Math.max(to.top, 0) + "px", width: to.width + "px", height: Math.min(to.height, innerHeight - Math.max(to.top, 0)) + "px" });
    document.body.append(shape);
    const h = parseFloat(shape.style.height);
    const sx = from.width / to.width, sy = from.height / h;
    const dx = from.left - to.left, dy = from.top - Math.max(to.top, 0);
    const grow = run(shape, [
      { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, opacity: 1 },
      { transform: "none", opacity: 1, offset: .8 },
      { transform: "none", opacity: 0 }
    ], { duration: M.long + 50, easing: M.decel });
    run(page, [{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }], { duration: M.long + 50, easing: M.standard });
    const done = () => shape.remove();
    if (grow) { grow.onfinish = done; grow.oncancel = done; } else done();
  }

  /* Settings tabs: shared axis X, the new panel comes from the side of the tab that was picked. */
  let tabIndex = null;
  const tabSelected = () => {
    const tabs = $$(".settings-nav [role=tab]");
    return { tabs, i: tabs.findIndex(t => t.getAttribute("aria-selected") === "true") };
  };
  const beforeTab = e => { if (e.target.closest?.(".settings-nav")) tabIndex = tabSelected().i; };
  const afterTab = e => {
    if (!e.target.closest?.(".settings-nav") || tabIndex == null) return;
    const before = tabIndex; tabIndex = null;
    requestAnimationFrame(() => {
      const { i } = tabSelected();
      if (i < 0 || i === before) return;
      const panel = document.getElementById("settings-panel-" + i);
      if (still()) { run(panel, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "linear" }); return; }
      const dir = i > before ? 1 : -1;
      run(panel, [{ opacity: 0, transform: `translateX(${24 * dir}px)` }, { opacity: 1, transform: "none" }], { duration: M.medium, easing: M.decel });
    });
  };
  document.addEventListener("pointerdown", beforeTab, true);
  document.addEventListener("keydown", beforeTab, true);
  document.addEventListener("click", afterTab);
  document.addEventListener("keyup", afterTab);

  /* Filters and the metric cards that filter: the list fades to its new content in place. */
  document.addEventListener("click", e => {
    const hit = e.target.closest?.("[data-filter],[data-segment]");
    if (!hit || !hit.closest("#app")) return;
    requestAnimationFrame(() => {
      const list = $(".app .page .table-wrap") || $(".app .page .nc-list") || $(".app .page .data-grid");
      if (list) run(list, [{ opacity: .2 }, { opacity: 1 }], { duration: M.short + 50, easing: M.standard });
    });
  });
})();

/* A6 (iPhone): the large title scrolls away with the content, then a 17 pt inline title fades into the nav bar.
   Purpose: the screen name stays visible after the large title has gone. The inline title is a copy of the h1,
   hidden from screen readers; the fade lives in work/native.css (none with reduced motion). */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains("native-ios") || typeof IntersectionObserver !== "function") return;
  const bar = document.querySelector("#app .topbar"), page = document.querySelector("#app .page");
  if (!bar || !page) return;
  const inline = document.createElement("span");
  inline.className = "native-inline-title";
  inline.setAttribute("aria-hidden", "true");
  bar.prepend(inline);
  let seen = null, io = null;
  const watch = () => {
    const h1 = page.querySelector(".page-intro h1");
    if (h1 === seen) return;
    seen = h1;
    io?.disconnect();
    bar.classList.remove("title-collapsed");
    inline.textContent = h1 ? h1.textContent.trim() : "";
    if (!h1) return;
    io = new IntersectionObserver(([e]) => {
      bar.classList.toggle("title-collapsed", e.target.isConnected && !e.isIntersecting && e.boundingClientRect.bottom <= (e.rootBounds?.top ?? 0) + 1);
    }, { rootMargin: `-${Math.round(bar.getBoundingClientRect().height)}px 0px 0px 0px` });
    io.observe(h1);
  };
  new MutationObserver(watch).observe(page, { childList: true, subtree: true });
  watch();
})();
