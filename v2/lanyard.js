/* Lanyard badge: verlet rope + pivoting card. Drag, fling, and it swings with page scroll. */
(() => {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;

  document.querySelectorAll("[data-lanyard]").forEach(box => {
    const cv = box.querySelector("canvas"), ctx = cv.getContext("2d"), card = box.querySelector(".badge");
    const SEG = 12, GAP = 6, G = 2200, DAMP = 0.992, ITER = 14;
    let W = 0, H = 0, dpr = 1, L = 20, Dc = 0, CW = 240, CH = 400;
    let pts = [], C = null, anchor = { x: 0, y: 0 };
    let drag = null, running = false, visible = false, dropped = false, last = 0, acc = 0;
    let lastScroll = scrollY;

    const P = (x, y, inv = 1) => ({ x, y, px: x, py: y, inv });

    function measure() {
      const r = box.getBoundingClientRect();
      const oldX = anchor.x;
      CW = card.offsetWidth; CH = card.offsetHeight;
      const small = innerWidth < 960, lift = small ? 0 : parseFloat(getComputedStyle(box).marginTop) * -1 || 0;
      const strap = (small ? 90 : 60) + lift;
      L = strap / SEG;
      H = Math.round(strap + GAP + CH + 30);
      box.style.height = H + "px";
      W = r.width; dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      Dc = GAP + CH / 2;
      anchor.x = W / 2; anchor.y = 0;
      if (pts.length) { const dx = anchor.x - oldX; pts.forEach(p => { p.x += dx; p.px += dx; }); C.x += dx; C.px += dx; pts[0].x = pts[0].px = anchor.x; }
    }

    function init() {
      measure();
      pts = [];
      // Start swung out to the side; it drops in when it scrolls into view.
      for (let i = 0; i <= SEG; i++) {
        const a = -1.05;
        pts.push(P(anchor.x + Math.sin(-a) * L * i, anchor.y + Math.cos(a) * L * i * 0.35, i === 0 ? 0 : 1));
      }
      const e = pts[SEG];
      C = P(e.x + Dc * 0.9, e.y + Dc * 0.4, 0.45);
    }

    function settle(n) { for (let i = 0; i < n; i++) step(1 / 60); }

    function step(dt) {
      const g = G * dt * dt;
      const all = pts.concat(C);
      for (const p of all) {
        if (!p.inv || p === drag?.pt) continue;
        const vx = (p.x - p.px) * DAMP, vy = (p.y - p.py) * DAMP;
        p.px = p.x; p.py = p.y;
        p.x += vx; p.y += vy + g;
      }
      if (drag) { const p = drag.pt; p.px = p.x; p.py = p.y; p.x += (drag.tx - p.x) * 0.5; p.y += (drag.ty - p.y) * 0.5; }
      for (let k = 0; k < ITER; k++) {
        pts[0].x = anchor.x; pts[0].y = anchor.y;
        for (let i = 0; i < SEG; i++) link(pts[i], pts[i + 1], L, i === 0 ? 0 : 1, 1);
        link(pts[SEG], C, Dc, 1, drag ? 0 : C.inv);
        // keep the card inside the box sideways
        C.x = Math.max(CW * 0.3, Math.min(W - CW * 0.3, C.x));
        C.y = Math.max(CH * 0.3, Math.min(H - CH * 0.45, C.y));
      }
    }

    function link(a, b, len, ia, ib) {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001;
      if (d <= len && b !== C) return; // rope is slack-able, card link is rigid
      const diff = (d - len) / d, s = ia + ib;
      if (!s) return;
      a.x += dx * diff * (ia / s); a.y += dy * diff * (ia / s);
      b.x -= dx * diff * (ib / s); b.y -= dy * diff * (ib / s);
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // strap
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      const path = () => {
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y - 4);
        for (let i = 1; i < SEG; i++) { const a = pts[i], b = pts[i + 1]; ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); }
        ctx.lineTo(pts[SEG].x, pts[SEG].y);
      };
      path(); ctx.strokeStyle = "#c8430f"; ctx.lineWidth = 18; ctx.stroke();
      path(); ctx.strokeStyle = "#ff5a1f"; ctx.lineWidth = 15; ctx.stroke();
      // wordmark along the strap
      ctx.fillStyle = "rgba(13,13,12,.85)";
      ctx.font = "700 9px Satoshi, system-ui, sans-serif";
      ctx.textBaseline = "middle";
      const text = "made by awad   ";
      let segs = [], total = 0;
      for (let i = 0; i < SEG; i++) { const a = pts[i], b = pts[i + 1]; const l = Math.hypot(b.x - a.x, b.y - a.y); segs.push([a, b, l]); total += l; }
      let s = 16, ci = 0;
      while (s < total - 24) {
        const ch = text[ci % text.length], w = ctx.measureText(ch).width + 0.6;
        let t = s, j = 0;
        while (j < segs.length - 1 && t > segs[j][2]) { t -= segs[j][2]; j++; }
        const [a, b, l] = segs[j], f = l ? t / l : 0;
        const x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, ang = Math.atan2(b.y - a.y, b.x - a.x);
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillText(ch, 0, 0); ctx.restore();
        s += w; ci++;
      }
      // metal clip
      const e = pts[SEG], ang = Math.atan2(C.x - e.x, C.y - e.y);
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(-ang);
      ctx.fillStyle = "#b9b6ae"; ctx.strokeStyle = "#6f6c66"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-9, -6, 18, GAP + 16, 4) : ctx.rect(-9, -6, 18, GAP + 16); ctx.fill(); ctx.stroke();
      ctx.restore();
      // card
      card.style.transform = `translate(${e.x - CW / 2}px, ${e.y + GAP}px) rotate(${-ang}rad)`;
    }

    function frame(t) {
      if (!running) return;
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; acc += dt;
      while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; }
      draw();
      requestAnimationFrame(frame);
    }
    const start = () => { if (running || reduce) return; running = true; last = performance.now(); requestAnimationFrame(frame); };
    const stop = () => { running = false; };

    // Scroll inertia: the badge lags behind the page and swings.
    addEventListener("scroll", () => {
      const dy = Math.max(-70, Math.min(70, scrollY - lastScroll)); lastScroll = scrollY;
      if (!visible || reduce || !pts.length) return;
      const k = coarse ? 0.35 : 1;
      for (let i = 1; i <= SEG; i++) pts[i].py -= dy * 0.18 * k * (i / SEG);
      C.py -= dy * 0.22 * k; C.px += dy * 0.06 * k;
    }, { passive: true });

    // Drag
    const local = e => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    let pending = null;
    const begin = e => {
      const p = local(e);
      drag = { pt: C, ox: C.x - p.x, oy: C.y - p.y, tx: C.x, ty: C.y };
      card.classList.add("is-drag"); start();
    };
    card.addEventListener("pointerdown", e => {
      if (reduce) return;
      if (e.pointerType === "mouse") { e.preventDefault(); card.setPointerCapture(e.pointerId); begin(e); }
      else pending = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    card.addEventListener("pointermove", e => {
      if (pending && !drag) {
        const dx = e.clientX - pending.x, dy = e.clientY - pending.y;
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { try { card.setPointerCapture(e.pointerId); } catch {} begin(e); pending = null; }
        return;
      }
      if (!drag) return;
      const p = local(e);
      drag.tx = Math.max(0, Math.min(W, p.x + drag.ox)); drag.ty = Math.max(0, Math.min(H + 120, p.y + drag.oy));
    });
    const end = () => { pending = null; if (!drag) return; drag = null; card.classList.remove("is-drag"); };
    card.addEventListener("pointerup", end); card.addEventListener("pointercancel", end);
    card.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); C.px -= 26; start(); }
    });
    card.tabIndex = 0;

    const boot = () => {
      init();
      if (reduce) { for (let i = 1; i <= SEG; i++) { pts[i].x = pts[i].px = anchor.x; pts[i].y = pts[i].py = L * i; } C.x = C.px = anchor.x; C.y = C.py = L * SEG + Dc; settle(60); draw(); return; }
      draw();
      new IntersectionObserver(([en]) => {
        visible = en.isIntersecting;
        if (visible) { if (!dropped) dropped = true; start(); } else stop();
      }, { rootMargin: "100px 0px" }).observe(box);
    };
    const img = card.querySelector("img");
    if (img.complete) boot(); else { img.addEventListener("load", boot, { once: true }); img.addEventListener("error", boot, { once: true }); }
    let rz, lastW = innerWidth; addEventListener("resize", () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rz); rz = setTimeout(() => { measure(); draw(); }, 120); });
    document.fonts && document.fonts.ready.then(() => pts.length && draw());
  });
})();
