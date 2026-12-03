(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Google PageSpeed Insights API key (free, Google Cloud). Empty = the check falls back to an email request.
  const PSI_KEY = "";
  let lastCheck = null;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const FORM_URL = "https://formsubmit.co/ajax/samir@madebyawad.com";

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1 });
    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href");
    const el = id.length > 1 && $(id);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, { offset: -72 }); else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }));

  /* ---------- Header + dock ---------- */
  const top = $(".top"), dock = $(".dock");
  const onScroll = () => top.classList.toggle("is-solid", scrollY > 20);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const vis = new Map();
  const dockIO = new IntersectionObserver(es => { es.forEach(e => vis.set(e.target, e.isIntersecting)); dock.classList.toggle("is-hidden", [...vis.values()].some(Boolean)); }, { threshold: 0.15 });
  $$("#start, .hero-grid, [data-hide-dock]").forEach(el => dockIO.observe(el));

  /* ---------- Text roll on buttons and nav links (after 21st.dev Text Roll / Flip Links) ---------- */
  function setRoll(el, text) {
    el.dataset.roll = text;
    el.setAttribute("aria-label", text);
    el.innerHTML = [...text].map((c, i) => `<span class="ch" aria-hidden="true" style="--i:${i}">${c === " " ? "&nbsp;" : esc(c)}</span>`).join("");
    el.classList.add("roll");
  }
  if (!reduce) {
    $$(".btn > span:not(.roll), .flip").forEach(el => {
      const t = el.textContent.trim(); if (t) setRoll(el, t);
    });
  }
  const setLabel = (el, text) => (el.classList.contains("roll") ? setRoll(el, text) : (el.textContent = text));

  /* ---------- Services dropdown ---------- */
  const dd = $(".dd"), ddBtn = $(".dd-btn");
  if (dd) {
    const setDD = open => { dd.classList.toggle("open", open); ddBtn.setAttribute("aria-expanded", open); };
    ddBtn.addEventListener("click", () => setDD(!dd.classList.contains("open")));
    dd.addEventListener("mouseenter", () => matchMedia("(hover: hover)").matches && setDD(true));
    dd.addEventListener("mouseleave", () => setDD(false));
    dd.addEventListener("focusout", e => { if (!dd.contains(e.relatedTarget)) setDD(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") setDD(false); });
  }

  /* ---------- Full-screen menu (after 21st.dev Immersive Full Screen Navigation) ---------- */
  const burger = $(".burger"), menu = $("#menu");
  if (burger && menu) {
    let open = false;
    const setMenu = v => {
      open = v;
      burger.setAttribute("aria-expanded", v); burger.setAttribute("aria-label", v ? "Close menu" : "Open menu");
      document.documentElement.classList.toggle("menu-open", v);
      if (v) { menu.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add("is-open"))); lenis && lenis.stop(); setTimeout(() => $("a", menu).focus({ preventScroll: true }), 350); }
      else { menu.classList.remove("is-open"); lenis && lenis.start(); setTimeout(() => { if (!open) menu.hidden = true; }, 650); }
    };
    burger.addEventListener("click", () => setMenu(!open));
    $$("a", menu).forEach(a => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", e => {
      if (!open) return;
      if (e.key === "Escape") { setMenu(false); burger.focus(); }
      if (e.key === "Tab") {
        const f = [burger, ...$$("a", menu)], i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* ---------- Cookie notice + cookieless analytics (after 21st.dev Cookie Consent) ---------- */
  const CK = "mba-consent", ck = $(".ck");
  const getCk = () => { try { return localStorage.getItem(CK); } catch { return null; } };
  const loadBeacon = () => {
    if (location.hostname !== "madebyawad.com" || $("script[data-cf-beacon]")) return;
    const sc = document.createElement("script");
    sc.type = "module"; sc.src = "https://static.cloudflareinsights.com/beacon.min.js";
    sc.dataset.cfBeacon = JSON.stringify({ token: "2cef708675b642ef9906dec54b81d44f" });
    document.body.appendChild(sc);
  };
  if (getCk() !== "no") loadBeacon();
  if (ck) {
    const show = () => { ck.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => ck.classList.add("is-in"))); };
    const hide = () => { ck.classList.remove("is-in"); setTimeout(() => (ck.hidden = true), 400); };
    if (!getCk()) setTimeout(show, 1400);
    $$("[data-ck]", ck).forEach(b => b.addEventListener("click", () => {
      try { localStorage.setItem(CK, b.dataset.ck); } catch {}
      if (b.dataset.ck === "ok") loadBeacon();
      hide();
    }));
    $$(".ck-open").forEach(b => b.addEventListener("click", show));
  }

  /* ---------- Reveal ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  $$(".rv").forEach(el => io.observe(el));

  /* ---------- Live demo site ---------- */
  const T = {
    restaurant: { img: "/img/demo/restaurant.webp", widget: `<div class="w-stick"><b>Ready</b><span>in 20 min</span></div>`, links: ["Menu","Catering","Visit"], label: "Restaurant", sample: "Rosa's Kitchen", call: "Call", kick: "Family kitchen in Orlando", h: "Come hungry.",
      sub: n => `Cooked fresh every day at ${n}. Order pickup in two taps or grab a table tonight.`, cta: "Order pickup", cta2: "See the menu",
      row: [["Pollo a la brasa", "$14"], ["Lomo saltado", "$18"], ["Tres leches", "$7"]], hours: "Open today 11am to 10pm" },
    contractor: { img: "/img/demo/contractor.webp", widget: `<div class="w-est"><label><small>Zip code</small><span>32801</span></label><label><small>Project</small><span>Roof repair</span></label><span class="w-go">Get my estimate</span></div>`, links: ["Services","Projects","Reviews"], label: "Contractor", sample: "Hill Roofing", call: "Free estimate", kick: "Licensed and insured in Central Florida", h: "Built right the first time.",
      sub: n => `${n} handles roofs, remodels and repairs. Send a photo of the job and get a price within 48 hours.`, cta: "Get an estimate", cta2: "See our work",
      row: [["Roofing", "repair and replace"], ["Remodels", "kitchens and baths"], ["Financing", "for bigger jobs"]], hours: "Mon to Sat, 7am to 6pm" },
    salon: { img: "/img/demo/salon.webp", widget: `<div class="w-slots"><small>Next openings</small><div><span class="on">Today 2:30</span><span>Today 4:00</span><span>Fri 10:15</span></div></div>`, links: ["Services","Team","Prices"], label: "Salon", sample: "Studio Nine", call: "Book", kick: "Hair, color and nails", h: "Your chair is ready.",
      sub: n => `Pick a time at ${n} and you're booked. You get a reminder the day before.`, cta: "Book a time", cta2: "Prices",
      row: [["Today", "2:30 pm"], ["Today", "4:00 pm"], ["Tomorrow", "10:15 am"]], slots: true, hours: "Tue to Sun, 9am to 7pm" },
    cleaning: { img: "/img/demo/cleaning.webp", widget: `<div class="w-calc"><small>Instant price</small><p><span>Bedrooms</span><i>-</i><b>3</b><i>+</i></p><p><span>Bathrooms</span><i>-</i><b>2</b><i>+</i></p><div class="w-total"><span>Your price</span><b>$165</b></div></div>`, links: ["Services","Prices","Areas"], label: "Cleaning", sample: "Bright Home Co.", call: "Call", kick: "Homes and offices", h: "Come home to clean.",
      sub: n => `${n} cleans on your schedule. See your price before you book, no phone tag.`, cta: "See my price", cta2: "How it works",
      row: [["3 bed, 2 bath", "$165"], ["Deep clean", "from $240"], ["Move out", "from $290"]], hours: "Booking 7 days a week" },
    auto: { img: "/img/demo/auto.webp", widget: `<div class="w-price"><p><span>Oil change</span><b>$49</b></p><p><span>Brake check</span><b>Free</b></p><p><span>Diagnostics</span><b>$89</b></p><p><span>Tire rotation</span><b>$25</b></p></div>`, links: ["Services","Prices","Visit"], label: "Auto shop", sample: "Mike's Garage", call: "Call", kick: "Brakes, tires, oil and diagnostics", h: "Back on the road today.",
      sub: n => `Know the price at ${n} before any work starts. Most repairs done the same day.`, cta: "Book service", cta2: "Prices",
      row: [["Oil change", "from $49"], ["Brake check", "free"], ["Tires", "same day"]], hours: "Mon to Fri, 8am to 6pm" },
    office: { img: "/img/demo/office.webp", widget: `<div class="w-cal"><small>Book a free 15-minute call</small><div class="w-days"><span>Mon<b>8</b></span><span class="on">Tue<b>9</b></span><span>Wed<b>10</b></span><span>Thu<b>11</b></span></div><div class="w-times"><span>9:00</span><span class="on">10:30</span><span>2:00</span></div></div>`, links: ["Services","About","Contact"], label: "Office", sample: "Vega Tax Group", call: "Book a call", kick: "Taxes, insurance and planning", h: "Advice you can act on.",
      sub: n => `${n} helps families and small businesses plan ahead. Start with a free 15-minute call.`, cta: "Book a free call", cta2: "Services",
      row: [["Free call", "15 minutes"], ["Se habla", "español"], ["Evenings", "by appointment"]], hours: "Mon to Fri, 9am to 6pm" }
  };
  const demo = $("#demo"), input = $("#biz");
  let trade = "restaurant", userName = "", shown = T.restaurant.sample;
  const clean = s => s.replace(/\s+/g, " ").trim();
  const poss = n => /s$/i.test(n) ? n + "'" : n + "'s";
  const slug = n => (n.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "") || "yourbusiness").slice(0, 24);

  function paint() {
    if (!demo) return;
    const t = T[trade], n = shown;
    demo.dataset.trade = trade;
    $$("[data-name]").forEach(el => (el.textContent = n));
    $("[data-dom]").textContent = slug(n);
    const f = k => $(`[data-f="${k}"]`, demo);
    $(".d-links", demo).innerHTML = t.links.map(l => `<span>${l}</span>`).join("");
    f("call").textContent = t.call; f("kick").textContent = t.kick; f("h").textContent = t.h;
    f("sub").textContent = t.sub(n).replace(/../g, "."); f("cta").textContent = t.cta; f("cta2").textContent = t.cta2; f("hours").textContent = t.hours;
    const im = $("[data-img]", demo); if (!im.src.endsWith(t.img)) im.src = t.img;
    f("widget").innerHTML = t.widget;
    const row = f("row");
    row.className = "d-row b" + (t.slots ? " slots" : "");
    row.innerHTML = t.row.map(([a, b]) => `<li>${t.slots ? `${a}<br>${b}` : `<b>${a}</b>${b}`}</li>`).join("");
    const close = $("[data-name-or]");
    close.textContent = userName ? poss(userName) : "your";
    renderRecap();
  }
  let buildTimer;
  function rebuild() {
    if (reduce) return paint();
    demo.classList.add("is-building");
    clearTimeout(buildTimer);
    buildTimer = setTimeout(() => {
      paint();
      const parts = $$(".b", demo);
      parts.forEach((p, i) => { p.style.transitionDelay = i * 70 + "ms"; });
      requestAnimationFrame(() => demo.classList.remove("is-building"));
      setTimeout(() => parts.forEach(p => (p.style.transitionDelay = "")), 900);
    }, 260);
  }

  // Autoplay: cycle sample businesses until the visitor touches the form.
  const order = Object.keys(T);
  let auto = !reduce, autoIdx = 0, autoTimer;
  function typeInto(text, done) {
    let i = 0; input.value = "";
    const step = () => { if (!auto) return; input.value = text.slice(0, ++i); if (i < text.length) autoTimer = setTimeout(step, 55); else done && done(); };
    step();
  }
  function autoNext() {
    if (!auto) return;
    trade = order[autoIdx % order.length]; autoIdx++;
    shown = T[trade].sample;
    $(`input[name=trade][value=${trade}]`).checked = true;
    rebuild();
    typeInto(shown, () => { autoTimer = setTimeout(autoNext, 2600); });
  }
  function stopAuto() {
    if (!auto) return;
    auto = false; clearTimeout(autoTimer);
    if (!userName) input.value = "";
  }
  if (demo) {
  addEventListener("load", () => setTimeout(() => Object.values(T).forEach(t => { const i = new Image(); i.src = t.img; }), 400));
  input.addEventListener("focus", stopAuto);
  input.addEventListener("input", () => {
    stopAuto();
    userName = clean(input.value);
    shown = userName || T[trade].sample;
    paint();
  });
  $$("input[name=trade]").forEach(r => r.addEventListener("change", () => {
    stopAuto(); trade = r.value;
    if (!userName) shown = T[trade].sample;
    rebuild();
  }));
  $(".trades").addEventListener("pointerdown", stopAuto);
  paint();
  if (auto) {
    input.value = "";
    autoTimer = setTimeout(autoNext, 900);
    // Pause the loop while the hero is off screen.
    new IntersectionObserver(([e]) => {
      if (!auto) return;
      if (!e.isIntersecting) clearTimeout(autoTimer); else { clearTimeout(autoTimer); autoTimer = setTimeout(autoNext, 600); }
    }).observe(demo);
  } else input.value = shown;
  }

  /* ---------- Scrolling screenshots ---------- */
  if (window.gsap && window.ScrollTrigger && !reduce) {
    $$(".case").forEach(c => {
      $$(".scroller", c).forEach(img => {
        const box = img.parentElement;
        const dist = () => Math.max(0, img.offsetHeight - box.offsetHeight);
        gsap.to(img, { y: () => -dist(), ease: "none",
          scrollTrigger: { trigger: c, start: "top 85%", end: "bottom 15%", scrub: 0.6, invalidateOnRefresh: true } });
      });
    });
    addEventListener("load", () => ScrollTrigger.refresh());
  }

  /* ---------- Site check ---------- */
  const cForm = $("#check-form") || document.createElement("form"), cOut = $("#check-out"), urlIn = $("#url"), urlErr = $("#url-err");
  function normUrl(v) {
    v = v.trim(); if (!v) return null;
    if (!/^https?:\/\//i.test(v)) v = "https://" + v;
    try { const u = new URL(v); return /\./.test(u.hostname) ? u.href : null; } catch { return null; }
  }
  function fallback(url) {
    cOut.innerHTML = `<p class="check-msg">Leave your email and I'll run Google's test on <strong>${esc(new URL(url).hostname)}</strong> and send you the score and top fixes within one business day.</p>
      <form class="check-row" id="check-mail" novalidate><input class="try-input" type="email" name="email" placeholder="you@business.com" autocomplete="email" inputmode="email" aria-label="Your email" required><button class="btn" type="submit"><span>Send me results</span><svg><use href="#i-arrow"/></svg></button></form><p class="err" id="mail-err" role="alert"></p>`;
    $("#check-mail").addEventListener("submit", async e => {
      e.preventDefault();
      const em = e.target.email.value.trim(), err = $("#mail-err");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { err.textContent = "Enter an email so I can send the results."; return; }
      err.textContent = "";
      try {
        const r = await fetch(FORM_URL, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ _subject: "Site check request: " + url, email: em, website: url, business: userName || "", _template: "table" }) });
        if (!r.ok) throw 0;
        cOut.innerHTML = `<p class="check-msg">Got it. Results for ${esc(new URL(url).hostname)} are on the way to ${esc(em)}.</p>`;
      } catch { err.textContent = "That didn't send. Email samir@madebyawad.com and I'll run it for you."; }
    });
  }
  cForm.addEventListener("submit", async e => {
    e.preventDefault();
    const url = normUrl(urlIn.value);
    if (!url) { urlErr.textContent = "Enter a web address, like yourbusiness.com"; urlIn.setAttribute("aria-invalid", "true"); return; }
    urlErr.textContent = ""; urlIn.removeAttribute("aria-invalid");
    if (!PSI_KEY) return fallback(url);
    cOut.innerHTML = `<p class="loading">Running Google's mobile test on ${esc(new URL(url).hostname)}. This takes about 20 seconds</p>`;
    try {
      const q = new URLSearchParams({ url, strategy: "mobile", category: "performance", key: PSI_KEY });
      const r = await fetch("https://www.googleapis.com/pagespeedonline/v5/runPagespeed?" + q);
      if (!r.ok) throw 0;
      const d = await r.json(), lh = d.lighthouseResult, a = lh.audits;
      const score = Math.round(lh.categories.performance.score * 100);
      const cls = score >= 90 ? "good" : score >= 50 ? "ok" : "bad";
      const verdict = score >= 90 ? "Fast. Your site is in good shape on phones." : score >= 50 ? "Slow enough that some visitors leave before it loads." : "Most phone visitors will wait too long and leave.";
      const fixes = Object.values(a).filter(x => x.details && x.details.type === "opportunity" && x.score !== null && x.score < 0.9)
        .sort((x, y) => (y.details.overallSavingsMs || 0) - (x.details.overallSavingsMs || 0)).slice(0, 3);
      lastCheck = { url, score };
      cOut.innerHTML = `<div class="score ${cls}"><b>${score}</b><span>out of 100 on mobile. ${verdict}</span></div>
        <dl class="metrics">
          <div><dt>Main content shows</dt><dd>${esc(a["largest-contentful-paint"].displayValue)}</dd></div>
          <div><dt>Page shifts</dt><dd>${esc(a["cumulative-layout-shift"].displayValue)}</dd></div>
          <div><dt>Blocked time</dt><dd>${esc(a["total-blocking-time"].displayValue)}</dd></div>
        </dl>
        ${fixes.length ? `<ol class="fixes">${fixes.map(x => `<li>${esc(x.title)}${x.details.overallSavingsMs ? `<small>Saves about ${(x.details.overallSavingsMs / 1000).toFixed(1)} s</small>` : ""}</li>`).join("")}</ol>` : ""}
        <a class="btn" href="#start"><span>Get these fixed</span><svg><use href="#i-arrow"/></svg></a>`;
      renderRecap();
    } catch { fallback(url); }
  });

  /* ---------- Close: recap + lead form ---------- */
  function renderRecap() {
    const rc = $("#recap"); if (!rc) return;
    const bits = [];
    if (userName) bits.push(`<b>Business</b>${esc(userName)}, ${T[trade].label.toLowerCase()}. A website starts at $1,500.`);
    if (lastCheck) bits.push(`<b>Your current site</b>${esc(new URL(lastCheck.url).hostname)} scored ${lastCheck.score} on mobile.`);
    rc.innerHTML = bits.map(b => `<p>${b}</p>`).join("");
    const fb = $("#f-biz");
    if (fb && userName && !fb.dataset.touched) fb.value = userName;
  }
  const fBiz = $("#f-biz"); fBiz && fBiz.addEventListener("input", e => (e.target.dataset.touched = "1"));
  $$("[data-pick]").forEach(a => a.addEventListener("click", () => {
    const box = $(`input[name=needs][value="${a.dataset.pick}"]`); if (box) box.checked = true;
  }));

  const lead = $("#lead") || document.createElement("form"), status = $("#status");
  const setErr = (el, msg) => { const p = el.closest(".f").querySelector(".err"); if (p) p.textContent = msg; el.toggleAttribute("aria-invalid", !!msg); if (msg) el.setAttribute("aria-invalid", "true"); };
  lead.addEventListener("submit", async e => {
    e.preventDefault();
    if (lead._honey.value) return;
    const name = $("#f-name"), email = $("#f-email"), biz = $("#f-biz"), consent = $("#f-consent");
    let bad = null;
    const chk = (el, ok, msg) => { setErr(el, ok ? "" : msg); if (!ok && !bad) bad = el; };
    chk(name, name.value.trim(), "Add your name.");
    chk(email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()), "Add an email I can reply to.");
    chk(biz, biz.value.trim(), "Add your business name.");
    chk(consent, consent.checked, "Check this box so I can reply.");
    if (bad) { bad.focus(); return; }
    const btn = $("button[type=submit]", lead), label = $(".btn-label", btn);
    btn.disabled = true; setLabel(label, "Sending");
    const needs = $$("input[name=needs]:checked", lead).map(c => c.value).join(", ");
    try {
      const r = await fetch(FORM_URL, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ _subject: "New project: " + biz.value.trim(), _template: "table", name: name.value.trim(), email: email.value.trim(),
          phone: $("#f-phone").value.trim(), business: biz.value.trim(), type: T[trade].label, needs, message: $("#f-msg").value.trim(),
          site_check: lastCheck ? `${lastCheck.url} scored ${lastCheck.score}` : "", source: "madebyawad.com/v2" }) });
      if (!r.ok) throw 0;
      lead.reset(); setLabel(label, "Sent");
      status.textContent = "Thanks. I'll reply within one business day.";
    } catch {
      btn.disabled = false; setLabel(label, "Send my project");
      status.textContent = "That didn't go through. Call (689) 219-1284 or email samir@madebyawad.com.";
    }
  });
})();
