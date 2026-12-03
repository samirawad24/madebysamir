/* Working examples for service pages: mini CRM (systems) and review card + profile score (Google Business Profile). */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- Mini CRM ---------------- */
  const crm = $("#crm");
  if (crm) {
    const cols = { new: "New", contacted: "Contacted", booked: "Booked", won: "Won" };
    const names = ["Jordan Reyes", "Alicia Brooks", "Sam Nguyen", "Priya Shah", "Marcus Bell", "Elena Cruz", "Tom Walsh"];
    let leads = [
      { id: 1, n: "Maria Lopez", need: "an appointment", src: "Google", stage: "booked", note: "Thu 10:00 am" },
      { id: 2, n: "Dev Patel", need: "a quote", src: "A referral", stage: "contacted", note: "Replied in 4 sec" },
      { id: 3, n: "Chris Hall", need: "a quote", src: "Instagram", stage: "won", note: "$1,200 job" }
    ];
    let nextId = 4, day = 0, clock = 21 * 60 + 42;
    const log = $("#crm-log");
    const time = () => { const h = Math.floor(clock / 60) % 24, m = clock % 60; return (day ? `Day ${day + 1}, ` : "") + `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
    const say = (txt, kind = "") => {
      const li = document.createElement("li");
      li.className = kind; li.innerHTML = `<time>${time()}</time><span>${txt}</span>`;
      log.prepend(li);
      requestAnimationFrame(() => li.classList.add("in"));
      while (log.children.length > 7) log.lastChild.remove();
    };
    function render() {
      $$(".crm-col", crm).forEach(col => {
        const st = col.dataset.stage, list = $(".crm-list", col);
        const items = leads.filter(l => l.stage === st);
        $(".crm-count", col).textContent = items.length;
        list.innerHTML = items.map(l => `<li class="crm-card${l.fresh ? " fresh" : ""}" data-id="${l.id}">
          <strong>${esc(l.n)}</strong><span>Needs ${esc(l.need)} · ${esc(l.src)}</span>${l.note ? `<em>${esc(l.note)}</em>` : ""}
          ${st === "contacted" ? `<button type="button" data-act="book">Book them</button>` : st === "booked" ? `<button type="button" data-act="win">Mark won</button>` : ""}</li>`).join("");
      });
      leads.forEach(l => (l.fresh = false));
      const total = leads.length, booked = leads.filter(l => l.stage === "booked" || l.stage === "won").length;
      const src = {}; leads.forEach(l => (src[l.src] = (src[l.src] || 0) + 1));
      const top = Object.entries(src).sort((a, b) => b[1] - a[1])[0];
      $("#s-leads").textContent = total;
      $("#s-booked").textContent = Math.round((booked / total) * 100) + "%";
      $("#s-src").textContent = top ? top[0] : "None";
    }
    crm.addEventListener("click", e => {
      const b = e.target.closest("button[data-act]"); if (!b) return;
      const l = leads.find(x => x.id === +b.closest(".crm-card").dataset.id);
      if (b.dataset.act === "book") {
        l.stage = "booked"; l.note = "Thu 2:30 pm"; l.fresh = true; clock += 7;
        say(`<b>${esc(l.n)}</b> picked Thursday at 2:30 pm from your booking link. Reminders set for the day before and an hour before.`, "ok");
      } else {
        l.stage = "won"; l.note = "Job done"; l.fresh = true; clock += 30;
        say(`<b>${esc(l.n)}</b> marked as won. A thank-you text with your review link goes out tomorrow at 10 am.`, "ok");
      }
      render();
    });
    $("#crm-form").addEventListener("submit", e => {
      e.preventDefault();
      const f = e.target, n = (f.n.value.trim() || names[nextId % names.length]).slice(0, 28);
      const need = f.need.value, src = f.src.value;
      const l = { id: nextId++, n, need, src, stage: "new", note: "Just now", fresh: true };
      leads.push(l); clock += 3; render();
      say(`Form received from <b>${esc(n)}</b>. Source: ${esc(src)}.`);
      const btn = $("button[type=submit]", f); btn.disabled = true;
      setTimeout(() => { say(`Text sent to your phone: "New lead: ${esc(n)} needs ${esc(need)}. Tap to call."`); }, 900);
      setTimeout(() => {
        clock += 1; l.stage = "contacted"; l.note = "Replied in 4 sec"; l.fresh = true; render();
        say(`Email and text sent to <b>${esc(n)}</b> with your booking link. They heard back in 4 seconds.`, "ok");
        btn.disabled = false; f.n.value = "";
      }, 2000);
    });
    $("#crm-skip").addEventListener("click", () => {
      day += 3; clock = 9 * 60 + 15;
      const waiting = leads.filter(l => l.stage === "contacted");
      if (!waiting.length) { say("Three days later. Nobody is waiting on a reply, so no follow-ups needed."); return; }
      waiting.forEach(l => { l.note = "Followed up, day 3"; l.fresh = true; });
      render();
      waiting.forEach(l => say(`No reply from <b>${esc(l.n)}</b> in 3 days. A follow-up text went out from your business number.`, "warn"));
    });
    render();
    say("Your CRM is running. Send a form to see what happens.");
  }

  /* ---------------- Review card ---------------- */
  const rc = $("#rc");
  if (rc && window.qrcode) {
    const nameIn = $("#rc-name"), linkIn = $("#rc-link"), qrBox = $("#rc-qr"), title = $("#rc-title"), note = $("#rc-note");
    let lastUrl = "";
    const target = () => {
      const link = linkIn.value.trim(), n = nameIn.value.trim() || "Your Business";
      if (/^https?:\/\/\S+\.\S+/i.test(link)) return link;
      return "https://www.google.com/search?q=" + encodeURIComponent(n + " reviews");
    };
    const makeQR = url => { const q = qrcode(0, "M"); q.addData(url); q.make(); return q; };
    function update() {
      const n = nameIn.value.trim() || "Your Business";
      title.textContent = n;
      const url = target(); lastUrl = url;
      const q = makeQR(url);
      qrBox.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
      note.textContent = linkIn.value.trim() ? "The code opens your review link." : "No link yet, so the code opens a Google search for your reviews. Paste your review link to point it straight at the review box.";
    }
    nameIn.addEventListener("input", update); linkIn.addEventListener("input", update);
    $("#rc-dl").addEventListener("click", () => {
      const n = nameIn.value.trim() || "Your Business", q = makeQR(lastUrl), cnt = q.getModuleCount();
      const W = 1200, H = 1600, c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d");
      x.fillStyle = "#f2efe8"; x.fillRect(0, 0, W, H);
      x.fillStyle = "#0d0d0c"; x.textAlign = "center";
      x.font = "700 92px Satoshi, system-ui, sans-serif";
      const words = n.split(" "); let line = "", lines = [];
      words.forEach(w => { const t = line ? line + " " + w : w; if (x.measureText(t).width > W - 200 && line) { lines.push(line); line = w; } else line = t; });
      lines.push(line); lines = lines.slice(0, 3);
      lines.forEach((l, i) => x.fillText(l, W / 2, 230 + i * 100));
      const y0 = 230 + lines.length * 100 + 10;
      x.font = "500 52px Satoshi, system-ui, sans-serif"; x.fillStyle = "rgba(13,13,12,.7)";
      x.fillText("Loved it? Leave us a review on Google.", W / 2, y0 + 40);
      const size = 640, cell = size / cnt, qx = (W - size) / 2, qy = y0 + 110;
      x.fillStyle = "#fff"; x.fillRect(qx - 40, qy - 40, size + 80, size + 80);
      x.fillStyle = "#0d0d0c";
      for (let r = 0; r < cnt; r++) for (let k = 0; k < cnt; k++) if (q.isDark(r, k)) x.fillRect(qx + k * cell, qy + r * cell, Math.ceil(cell), Math.ceil(cell));
      x.font = "500 40px Satoshi, system-ui, sans-serif"; x.fillStyle = "rgba(13,13,12,.6)";
      x.fillText("Point your phone camera here", W / 2, qy + size + 120);
      x.fillStyle = "#ff5a1f"; x.fillRect(0, H - 24, W, 24);
      const a = document.createElement("a");
      a.download = (n.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "review-card") + "-review-card.png";
      a.href = c.toDataURL("image/png"); document.body.appendChild(a); a.click(); a.remove();
    });
    update();
  }

  /* ---------------- Profile score ---------------- */
  const ps = $("#ps");
  if (ps) {
    const out = $("#ps-score"), verdict = $("#ps-verdict"), next = $("#ps-next");
    const run = () => {
      const boxes = $$("input[type=checkbox]", ps);
      let s = 0; boxes.forEach(b => b.checked && (s += +b.dataset.w));
      out.textContent = s;
      verdict.textContent = s >= 85 ? "Strong. Keep posting and asking for reviews." : s >= 50 ? "Halfway there. Customers are likely picking someone else nearby." : "Most people searching nearby won't pick you yet.";
      const miss = boxes.filter(b => !b.checked).sort((a, b) => b.dataset.w - a.dataset.w)[0];
      next.innerHTML = miss ? `Biggest fix next: <b>${esc(miss.closest("label").querySelector("span").textContent)}</b>` : "Nothing left on this list.";
    };
    ps.addEventListener("change", run); run();
  }
})();
