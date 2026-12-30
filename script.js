/* Cleared to Clean — v2 interactions. No dependencies. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wide = window.matchMedia("(min-width: 901px)");
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* hero redaction: start after first paint */
  requestAnimationFrame(function () { requestAnimationFrame(function () { doc.classList.add("ready"); }); });

  /* ── nav ── */
  var nav = $("#nav"), bar = $(".progress", nav), menuBtn = $("#menuBtn"), sheet = $("#sheet");
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    if (menuBtn) { menuBtn.setAttribute("aria-expanded", open); menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu"); }
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { setMenu(!document.body.classList.contains("menu-open")); });
  if (sheet) $$("a", sheet).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  /* section highlight in nav */
  var navLinks = $$('.nav-links a[href^="#"]');
  var sections = navLinks.map(function (a) { return $(a.getAttribute("href")); }).filter(Boolean);
  $$(".proof, .band, #contact").forEach(function (s) { sections.push(s); }); // no nav link: clears highlight
  sections.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });

  /* ── reveal ── */
  var revealEls = $$("[data-reveal]");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ── scroll-lit statement: split into words ── */
  var lit = $("[data-lit]"), words = [];
  if (lit) {
    var frag = document.createDocumentFragment();
    Array.prototype.slice.call(lit.childNodes).forEach(function (node) {
      var hl = node.nodeType === 1;
      var text = node.textContent;
      text.split(/(\s+)/).forEach(function (t) {
        if (!t) return;
        if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
        var s = document.createElement("span");
        s.className = "w" + (hl ? " hl" : "");
        s.textContent = t;
        frag.appendChild(s); words.push(s);
      });
    });
    lit.textContent = ""; lit.appendChild(frag);
  }

  /* ── counters ── */
  var counters = $$("[data-count]");
  function runCount(el) {
    var end = +el.getAttribute("data-count"), t0 = null, dur = 1400;
    function tick(t) {
      if (!t0) t0 = t;
      var k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(end * e);
      if (k < 1) requestAnimationFrame(tick);
    }
    el.textContent = "0"; requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window && !reduce) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  /* ── elements for the scroll loop ── */
  var glow = $(".hero-glow");
  var cards = $$(".svc");
  var fac = $("#facilities"), track = $("#facTrack"), facN = $("#facN"), facBar = $(".fac-bar");
  var steps = $("#steps"), stepEls = steps ? $$(".step", steps) : [], stepLine = steps ? $(".steps-line", steps) : null;
  var path = $("[data-path]");
  var facDist = 0;

  function measure() {
    if (!fac || !track) return;
    if (wide.matches && !reduce) {
      facDist = Math.max(0, track.scrollWidth - window.innerWidth);
      fac.style.height = (window.innerHeight + facDist) + "px";
    } else {
      facDist = 0; fac.style.height = ""; track.style.removeProperty("--x");
    }
  }

  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight;
    var max = document.documentElement.scrollHeight - vh;

    nav.classList.toggle("solid", y > 24);
    if (bar) bar.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : 0);

    // active nav link
    var cur = null;
    sections.forEach(function (s) { if (s.getBoundingClientRect().top <= vh * 0.35) cur = s.id; });
    navLinks.forEach(function (a) { if (a.getAttribute("href") === "#" + cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });

    if (reduce) return;

    if (glow && y < vh) glow.style.setProperty("--py", (y * 0.25) + "px");

    // lit words
    if (words.length) {
      var r = lit.getBoundingClientRect();
      var p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.35), 0, 1);
      var n = Math.round(p * words.length);
      for (var i = 0; i < words.length; i++) words[i].classList.toggle("on", i < n);
    }

    // stacked service cards: shrink + dim as the next one covers it
    for (var c = 0; c < cards.length - 1; c++) {
      var next = cards[c + 1].getBoundingClientRect(), me = cards[c].getBoundingClientRect();
      var k = clamp(1 - (next.top - me.top) / me.height, 0, 1);
      cards[c].style.setProperty("--s", (1 - k * 0.05).toFixed(4));
      cards[c].style.setProperty("--dim", (k * 0.45).toFixed(3));
    }

    // pinned horizontal facilities
    if (facDist > 0) {
      var fr = fac.getBoundingClientRect();
      var fp = clamp(-fr.top / facDist, 0, 1);
      track.style.setProperty("--x", (-fp * facDist).toFixed(1) + "px");
      if (facBar) facBar.style.setProperty("--fp", fp.toFixed(4));
      if (facN) facN.textContent = "0" + (1 + Math.min(5, Math.floor(fp * 6)));
    }

    // process line
    if (steps) {
      var sr = steps.getBoundingClientRect();
      var lp = clamp((vh * 0.6 - sr.top) / sr.height, 0, 1);
      stepLine.style.setProperty("--lp", lp.toFixed(4));
      stepEls.forEach(function (s) { s.classList.toggle("on", s.getBoundingClientRect().top < vh * 0.6); });
    }

    // careers path curve
    if (path) {
      var pr = path.getBoundingClientRect();
      path.style.setProperty("--pp", clamp((vh * 0.85 - pr.top) / (vh * 0.6), 0, 1).toFixed(4));
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { measure(); onScroll(); });
  if (wide.addEventListener) wide.addEventListener("change", function () { measure(); onScroll(); });
  window.addEventListener("load", function () { measure(); onScroll(); });
  measure(); frame();

  if (reduce) {
    words.forEach(function (w) { w.classList.add("on"); });
    stepEls.forEach(function (s) { s.classList.add("on"); });
  }

  /* ── careers: role buttons preselect the position ── */
  $$("[data-role]").forEach(function (a) {
    a.addEventListener("click", function () {
      var sel = $("#a-pos");
      if (sel) sel.value = a.getAttribute("data-role");
    });
  });

  /* ── forms (Formspree AJAX) ── */
  $$("form.form").forEach(function (form) {
    var btn = $("button[type=submit]", form), msg = $(".form-msg", form), label = btn.innerHTML;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      btn.disabled = true; btn.textContent = "Sending…"; msg.className = "form-msg"; msg.textContent = "";
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error(res.status);
          form.reset();
          msg.className = "form-msg ok"; msg.textContent = form.getAttribute("data-ok");
          btn.textContent = "Sent ✓";
        })
        .catch(function () {
          msg.className = "form-msg err";
          msg.textContent = "Something went wrong. Call (571) 999-2183 and we'll take it by phone.";
          btn.disabled = false; btn.innerHTML = label;
        });
    });
  });
})();
