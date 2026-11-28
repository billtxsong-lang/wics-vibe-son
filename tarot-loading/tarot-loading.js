/*
 * Tarot card-draw loading animation.
 *
 *   TarotLoader.show();                    // shuffle -> fan, repeated while data loads
 *   const data = await fetch(...).then(r => r.json());
 *   await TarotLoader.reveal(data.cards);  // flips exactly these cards (1-3), no randomness
 *   await TarotLoader.hide();              // fades out and removes it
 *
 * reveal() accepts a card id (0-21), "18_Moon", "The Moon", or API objects
 * { slot: "past", card_id: 18, is_upright: false }. Reversed cards end upside down.
 *
 * Needs tarot-loading.css. The card back is read from ../assets/tarot/back.png and the
 * faces from ../assets/cards/NN.webp relative to this script (options: assetsBase, facesBase).
 */
(function () {
  "use strict";

  const MAJOR = [
    ["00_Fool", "The Fool"],
    ["01_Magician", "The Magician"],
    ["02_High_Priestess", "The High Priestess"],
    ["03_Empress", "The Empress"],
    ["04_Emperor", "The Emperor"],
    ["05_Hierophant", "The Hierophant"],
    ["06_Lovers", "The Lovers"],
    ["07_Chariot", "The Chariot"],
    ["08_Strength", "Strength"],
    ["09_Hermit", "The Hermit"],
    ["10_Wheel_of_Fortune", "Wheel of Fortune"],
    ["11_Justice", "Justice"],
    ["12_Hanged_Man", "The Hanged Man"],
    ["13_Death", "Death"],
    ["14_Temperance", "Temperance"],
    ["15_Devil", "The Devil"],
    ["16_Tower", "The Tower"],
    ["17_Star", "The Star"],
    ["18_Moon", "The Moon"],
    ["19_Sun", "The Sun"],
    ["20_Judgement", "Judgement"],
    ["21_World", "The World"],
  ];

  const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI",
    "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

  const scriptSrc = document.currentScript && document.currentScript.src;
  const DEFAULT_BASE = scriptSrc ? new URL("../assets/tarot/", scriptSrc).href : "assets/tarot/";
  const DEFAULT_FACES = scriptSrc ? new URL("../assets/cards/", scriptSrc).href : "assets/cards/";
  const DECK_SIZE = 9;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pad = (n) => String(n).padStart(2, "0");

  // Accepts 18, "18", "18_Moon", "The Moon", or an API card {card_id, is_upright, slot}.
  function normalizeCard(c) {
    let id, upright = true, slot = "";
    if (c && typeof c === "object") {
      id = c.card_id ?? c.id;
      if (c.is_upright === false || c.upright === false) upright = false;
      if (c.slot) slot = String(c.slot);
    } else {
      id = c;
    }
    if (typeof id === "string") {
      const byName = MAJOR.findIndex(([file, name]) => name.toLowerCase() === id.toLowerCase() || file === id);
      id = byName >= 0 ? byName : parseInt(id, 10);
    }
    if (!Number.isInteger(id) || id < 0 || id > 21) throw new Error("TarotLoader: unknown card " + JSON.stringify(c));
    return { id, upright, slot };
  }

  let current = null; // the running loader instance

  // ---------- Decorative effects ----------

  const SVG_NS = "http://www.w3.org/2000/svg";
  const ZODIAC = "♈♉♊♋♌♍♎♏♐♑♒♓".split("").map((g) => g + "︎");
  const PLANETS = "☉☽☿♀♂♃♄".split("").map((g) => g + "︎");

  // A zodiac "magic circle": three rings that rotate at different speeds.
  function magicCircleSVG() {
    const c = 200;
    const parts = [];
    const pt = (r, deg) => {
      const a = ((deg - 90) * Math.PI) / 180;
      return [c + r * Math.cos(a), c + r * Math.sin(a)];
    };
    // Outer ring: double circle, ticks, zodiac glyphs.
    let outer = `<circle cx="${c}" cy="${c}" r="196" /><circle cx="${c}" cy="${c}" r="188" /><circle cx="${c}" cy="${c}" r="160" />`;
    for (let i = 0; i < 72; i++) {
      const [x1, y1] = pt(188, i * 5), [x2, y2] = pt(i % 6 ? 183 : 176, i * 5);
      outer += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" />`;
    }
    ZODIAC.forEach((g, i) => {
      const [x, y] = pt(170, i * 30 + 15);
      outer += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${i * 30 + 15} ${x.toFixed(1)} ${y.toFixed(1)})">${g}</text>`;
      const [lx1, ly1] = pt(160, i * 30), [lx2, ly2] = pt(176, i * 30);
      outer += `<line x1="${lx1.toFixed(1)}" y1="${ly1.toFixed(1)}" x2="${lx2.toFixed(1)}" y2="${ly2.toFixed(1)}" />`;
    });
    parts.push(`<g class="ring ring--outer">${outer}</g>`);

    // Middle ring: planets, dotted circle, interlaced triangles (hexagram).
    let mid = `<circle cx="${c}" cy="${c}" r="140" stroke-dasharray="1 5" /><circle cx="${c}" cy="${c}" r="118" />`;
    PLANETS.forEach((g, i) => {
      const [x, y] = pt(129, (i * 360) / PLANETS.length);
      mid += `<text class="small" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${g}</text>`;
    });
    const tri = (rot) => [0, 120, 240].map((d) => pt(118, d + rot).map((v) => v.toFixed(1)).join(",")).join(" ");
    mid += `<polygon points="${tri(0)}" /><polygon points="${tri(180)}" />`;
    parts.push(`<g class="ring ring--mid">${mid}</g>`);

    // Inner ring: eight-point star and an eye-like core.
    let inner = `<circle cx="${c}" cy="${c}" r="58" /><circle cx="${c}" cy="${c}" r="52" stroke-dasharray="2 3" />`;
    const star = [];
    for (let i = 0; i < 16; i++) star.push(pt(i % 2 ? 22 : 56, i * 22.5).map((v) => v.toFixed(1)).join(","));
    inner += `<polygon points="${star.join(" ")}" /><circle cx="${c}" cy="${c}" r="9" />`;
    parts.push(`<g class="ring ring--inner">${inner}</g>`);

    return `<svg viewBox="0 0 400 400" aria-hidden="true">${parts.join("")}</svg>`;
  }

  // Canvas particles: rising gold dust, shooting stars, sparks.
  class Fx {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.parts = [];
      this.meteors = [];
      this.nextMeteor = 1500;
      this.trail = null; // function returning points to sprinkle sparks on
      this.resize = this.resize.bind(this);
      this.frame = this.frame.bind(this);
      window.addEventListener("resize", this.resize);
      this.resize();
      for (let i = 0; i < 70; i++) this.addDust(true);
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.W = this.canvas.clientWidth;
      this.H = this.canvas.clientHeight;
      this.canvas.width = this.W * dpr;
      this.canvas.height = this.H * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    addDust(anywhere) {
      this.parts.push({
        kind: "dust",
        x: Math.random() * this.W,
        y: anywhere ? Math.random() * this.H : this.H + 10,
        vx: (Math.random() - 0.5) * 6,
        vy: -(6 + Math.random() * 16),
        size: 0.6 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        life: Infinity,
      });
    }
    spark(x, y, { speed = 60, size = 1.6, life = 0.9, hue = 45 } = {}) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random());
      this.parts.push({ kind: "spark", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10,
        size: size * (0.5 + Math.random()), life, max: life, hue });
    }
    burst(x, y, n = 60, speed = 180) {
      for (let i = 0; i < n; i++) this.spark(x, y, { speed, size: 2.2, life: 0.8 + Math.random() * 0.8, hue: 38 + Math.random() * 20 });
    }
    frame(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      const { ctx, W, H } = this;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      // Sparkle trails behind moving cards.
      if (this.trail) {
        for (const p of this.trail()) if (Math.random() < 0.5) this.spark(p.x, p.y, { speed: 25, size: 1.3, life: 0.7 });
      }

      // Shooting stars.
      this.nextMeteor -= dt * 1000;
      if (this.nextMeteor <= 0) {
        this.nextMeteor = 2200 + Math.random() * 3500;
        const fromLeft = Math.random() < 0.5;
        this.meteors.push({ x: fromLeft ? Math.random() * W * 0.5 : W * (0.5 + Math.random() * 0.5), y: Math.random() * H * 0.35,
          vx: (fromLeft ? 1 : -1) * (500 + Math.random() * 300), vy: 220 + Math.random() * 120, life: 0.9 });
      }
      this.meteors = this.meteors.filter((m) => (m.life -= dt) > 0);
      for (const m of this.meteors) {
        m.x += m.vx * dt; m.y += m.vy * dt;
        const tx = m.x - m.vx * 0.12, ty = m.y - m.vy * 0.12;
        const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
        g.addColorStop(0, `rgba(255,240,200,${Math.min(1, m.life * 1.5)})`);
        g.addColorStop(1, "rgba(255,240,200,0)");
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
      }

      // Dust and sparks.
      let dust = 0;
      this.parts = this.parts.filter((p) => {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind === "dust") {
          dust++;
          p.phase += dt * 2;
          if (p.y < -10) return false;
          const tw = 0.35 + 0.35 * Math.sin(p.phase);
          this.glow(p.x, p.y, p.size, `rgba(246,214,140,${tw})`);
          return true;
        }
        p.life -= dt;
        if (p.life <= 0) return false;
        p.vy += 40 * dt; p.vx *= 0.98; p.vy *= 0.98;
        const k = p.life / p.max;
        this.glow(p.x, p.y, p.size * (0.6 + k), `hsla(${p.hue},90%,${60 + 25 * k}%,${k})`);
        return true;
      });
      while (dust < 70) { this.addDust(false); dust++; }

      ctx.globalCompositeOperation = "source-over";
      this.raf = requestAnimationFrame(this.frame);
    }
    glow(x, y, r, color) {
      const { ctx } = this;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.arc(x, y, r * 3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    stop() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener("resize", this.resize);
    }
  }

  class Loader {
    constructor(opts) {
      this.base = (opts.assetsBase || DEFAULT_BASE).replace(/\/?$/, "/");
      this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.facesBase = (opts.facesBase || DEFAULT_FACES).replace(/\/?$/, "/");
      this.running = true;
      this.target = null;
      this.tapToFlip = opts.tapToFlip !== false; // default: the user turns the cards over
      this.onFlip = opts.onFlip || null;
      this.build(opts.text || "Drawing your card");
      this.loop();
    }

    build(text) {
      const root = document.createElement("div");
      root.className = "tarot-loader";
      root.setAttribute("role", "status");
      root.setAttribute("aria-live", "polite");

      for (let i = 0; i < 40; i++) {
        const s = document.createElement("span");
        s.className = "tarot-loader__star";
        s.style.left = Math.random() * 100 + "%";
        s.style.top = Math.random() * 100 + "%";
        s.style.animationDelay = (Math.random() * 3).toFixed(2) + "s";
        root.appendChild(s);
      }

      // Background layers: nebula clouds, magic circle, particle canvas, light rays.
      const nebula = document.createElement("div");
      nebula.className = "tarot-fx-nebula";
      nebula.innerHTML = "<i></i><i></i><i></i>";
      root.appendChild(nebula);

      this.circle = document.createElement("div");
      this.circle.className = "tarot-fx-circle";
      this.circle.innerHTML = magicCircleSVG();
      root.appendChild(this.circle);

      this.canvas = document.createElement("canvas");
      this.canvas.className = "tarot-fx-canvas";
      root.appendChild(this.canvas);

      this.rays = document.createElement("div");
      this.rays.className = "tarot-fx-rays";
      root.appendChild(this.rays);

      const stage = document.createElement("div");
      stage.className = "tarot-loader__stage";
      root.appendChild(stage);

      this.cards = [];
      for (let i = 0; i < DECK_SIZE; i++) {
        const el = document.createElement("div");
        el.className = "tarot-card";
        el.innerHTML =
          '<div class="tarot-card__face tarot-card__back"><img alt="" src="' + this.base + 'back.png"></div>' +
          '<div class="tarot-card__face tarot-card__front"><img alt=""></div>';
        stage.appendChild(el);
        const card = { el, img: el.querySelector(".tarot-card__front img"), s: { x: 0, y: 0, rot: 0, ry: 0, sc: 1 } };
        this.cards.push(card);
        this.apply(card);
      }

      this.caption = document.createElement("div");
      this.caption.className = "tarot-loader__caption";
      root.appendChild(this.caption);

      const status = document.createElement("div");
      status.className = "tarot-loader__status";
      status.textContent = text;
      root.appendChild(status);
      this.status = status;

      this.root = root;
      this.stage = stage;
      document.body.appendChild(root);

      this.center = this.center.bind(this);
      window.addEventListener("resize", this.center);
      this.center();
      if (!this.reduced) this.fx = new Fx(this.canvas);
    }

    // Keep the magic circle and light rays centred on the cards.
    center() {
      const r = this.stage.getBoundingClientRect(), o = this.root.getBoundingClientRect();
      this.root.style.setProperty("--cx", r.left - o.left + r.width / 2 + "px");
      this.root.style.setProperty("--cy", r.top - o.top + r.height / 2 + "px");
    }

    cardCenter(card) {
      const r = card.el.getBoundingClientRect(), o = this.root.getBoundingClientRect();
      return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 };
    }

    // Sprinkle sparks behind a few cards while they move.
    trailOn(cards) { if (this.fx) this.fx.trail = () => cards.map((c) => this.cardCenter(c)); }
    trailOff() { if (this.fx) this.fx.trail = null; }

    // One-off decorative element at a card (expanding ring, flash).
    pulse(card, cls) {
      const p = this.cardCenter(card);
      const el = document.createElement("div");
      el.className = cls;
      el.style.left = p.x + "px";
      el.style.top = p.y + "px";
      this.root.appendChild(el);
      el.addEventListener("animationend", () => el.remove());
    }

    get w() { return this.cards[0].el.offsetWidth; }
    get h() { return this.cards[0].el.offsetHeight; }

    tf(s) {
      return `translate(${s.x}px, ${s.y}px) rotate(${s.rot}deg) rotateY(${s.ry}deg) scale(${s.sc})`;
    }
    apply(card) { card.el.style.transform = this.tf(card.s); }

    // Animate a card from its current state to `to` (partial state).
    move(card, to, duration, { delay = 0, easing = "cubic-bezier(.4,.0,.2,1)" } = {}) {
      const from = this.tf(card.s);
      Object.assign(card.s, to);
      const target = this.tf(card.s);
      const anim = card.el.animate([{ transform: from }, { transform: target }], {
        duration, delay, easing, fill: "backwards",
      });
      card.el.style.transform = target;
      return anim.finished.catch(() => {});
    }
    fade(card, opacity, duration, delay = 0) {
      const from = getComputedStyle(card.el).opacity;
      card.el.style.opacity = opacity;
      return card.el.animate([{ opacity: from }, { opacity }], { duration, delay, fill: "backwards" })
        .finished.catch(() => {});
    }
    all(promises) { return Promise.all(promises); }

    loadImage(img, src) {
      img.src = src;
      const ready = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      return Promise.race([ready, sleep(2500)]);
    }

    async stack(duration) {
      await this.all(this.cards.map((c, i) =>
        this.move(c, { x: 0, y: -i * 1.2, rot: (i % 2 ? 1 : -1) * Math.random() * 2, ry: 0, sc: 1 }, duration, { delay: i * 15 })));
    }

    async shuffle() {
      const w = this.w;
      this.trailOn([this.cards[0], this.cards[this.cards.length - 1]]);
      for (let round = 0; round < 2 && this.running; round++) {
        await this.all(this.cards.map((c, i) => {
          const side = i % 2 ? 1 : -1;
          return this.move(c, { x: side * w * 0.62, y: -i * 1.2 - 6, rot: side * 9 }, 220, { delay: i * 12 });
        }));
        // Shuffle stacking order so the riffle looks real.
        this.cards.forEach((c) => { c.el.style.zIndex = Math.floor(Math.random() * 100); });
        await this.all(this.cards.map((c, i) =>
          this.move(c, { x: 0, y: -i * 1.2, rot: (Math.random() - 0.5) * 4 }, 220, { delay: i * 12 })));
      }
      this.trailOff();
    }

    async fan() {
      const n = this.cards.length;
      const R = this.h * 1.25;
      const spread = 56; // total degrees
      this.cards.forEach((c, i) => { c.el.style.zIndex = i; });
      this.trailOn([this.cards[0], this.cards[n - 1]]);
      setTimeout(() => this.trailOff(), 650);
      await this.all(this.cards.map((c, i) => {
        const a = -spread / 2 + (spread * i) / (n - 1);
        const rad = (a * Math.PI) / 180;
        return this.move(c, {
          x: R * Math.sin(rad), y: R * (1 - Math.cos(rad)) + this.h * 0.1, rot: a,
        }, 480, { delay: i * 25, easing: "cubic-bezier(.2,.8,.2,1)" });
      }));
    }

    // Called by TarotLoader.reveal(): remember which cards to show; the loop picks it up
    // after the current shuffle/fan finishes.
    // `targets` is a list of cards, or { error: "message" } to end on an error.
    requestReveal(targets) {
      if (this.revealing) return this.revealing;
      this.target = targets;
      this.revealing = new Promise((resolve) => { this.resolveReveal = resolve; });
      return this.revealing;
    }

    async showTargets(targets) {
      const n = targets.length;
      // Fixed (not random) cards from the fan: the middle one, or three evenly spaced.
      const mid = Math.floor(this.cards.length / 2);
      const picks = n === 1 ? [mid] : n === 2 ? [mid - 2, mid + 2] : [mid - 3, mid, mid + 3];
      const chosen = picks.map((i) => this.cards[i]);
      const others = this.cards.filter((c) => !chosen.includes(c));
      const imgsReady = Promise.all(chosen.map((c, i) => this.loadImage(c.img, this.facesBase + pad(targets[i].id) + ".webp")));

      // Single card sits large in the middle; several cards sit side by side.
      const sc = n === 1 ? 1.2 : 0.9;
      const gap = this.w * (n === 1 ? 0 : 1.02);
      const xs = chosen.map((_, i) => (i - (n - 1) / 2) * gap);

      // Lift the chosen cards out of the fan.
      chosen.forEach((c, i) => { c.el.style.zIndex = 200 + i; });
      await this.all(chosen.map((c, i) =>
        this.move(c, { y: c.s.y - this.h * 0.28 }, 260, { delay: i * 120, easing: "ease-out" })));
      chosen.forEach((c) => { c.el.classList.add("is-chosen"); this.pulse(c, "tarot-fx-ring"); });
      this.root.classList.add("is-choosing");
      this.trailOn(chosen);

      // The rest gather behind and dim; chosen cards move into place.
      await this.all([
        ...others.map((c, i) => this.move(c, { x: 0, y: this.h * 0.02 - i * 1.2, rot: 0, sc: 0.85 }, 500, { delay: i * 15 })),
        ...others.map((c) => this.fade(c, n === 1 ? 0.15 : 0, 500)),
        ...chosen.map((c, i) => this.move(c, { x: xs[i], y: -this.h * 0.08, rot: 0, sc }, 520,
          { delay: i * 60, easing: "cubic-bezier(.2,.8,.2,1)" })),
      ]);

      this.trailOff();
      await imgsReady;
      if (!this.running) return;

      // Captions: one per card.
      this.caption.style.setProperty("--cols", n);
      this.caption.style.width = n === 1 ? "" : gap * n + "px";
      this.caption.innerHTML = targets.map((t) =>
        `<div class="item">${t.slot ? `<div class="slot">${t.slot}</div>` : ""}` +
        `<div class="num">${ROMAN[t.id]}</div><div class="name">${MAJOR[t.id][1]}</div>` +
        `${t.upright ? "" : '<div class="rev">Reversed</div>'}</div>`).join("");

      this.caption.classList.add("is-visible");

      // Turn one card face up; reversed cards end upside down.
      const flipCard = async (i) => {
        this.root.classList.add("is-flipping");
        const flip = this.move(chosen[i], { ry: 180, rot: targets[i].upright ? 0 : 180, sc: sc * 1.06 }, 720,
          { easing: "cubic-bezier(.45,.05,.3,1)" });
        // Flash and burst of sparks as the face turns towards us.
        setTimeout(() => {
          this.pulse(chosen[i], "tarot-fx-flash");
          if (this.fx) { const p = this.cardCenter(chosen[i]); this.fx.burst(p.x, p.y, n === 1 ? 90 : 50); }
        }, 330);
        await flip;
        this.caption.children[i].classList.add("is-visible");
        if (this.onFlip) this.onFlip(targets[i], i);
      };

      if (this.tapToFlip) {
        await this.waitForTaps(chosen, targets, flipCard);
      } else {
        for (let i = 0; i < n && this.running; i++) {
          await flipCard(i);
          if (i < n - 1) await sleep(250);
        }
      }
      this.root.classList.add("is-revealed");
      this.root.setAttribute("aria-label", "Your cards: " + targets.map((t) =>
        (t.slot ? t.slot + ": " : "") + MAJOR[t.id][1] + (t.upright ? "" : " (reversed)")).join(", "));
    }

    // Let the user turn each card over themselves (click, tap, or Enter/Space).
    waitForTaps(chosen, targets, flipCard) {
      const n = chosen.length;
      this.setStatus(n === 1 ? "Tap the card to reveal it" : "Tap each card to reveal it", true);
      let left = n;
      return new Promise((resolve) => {
        chosen.forEach((c, i) => {
          const el = c.el;
          const label = (targets[i].slot ? targets[i].slot + " " : "") + "card";
          el.classList.add("is-awaiting");
          el.setAttribute("role", "button");
          el.setAttribute("tabindex", "0");
          el.setAttribute("aria-label", "Reveal the " + label);
          const go = async (e) => {
            if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            el.removeEventListener("click", go);
            el.removeEventListener("keydown", go);
            el.classList.remove("is-awaiting");
            el.removeAttribute("role");
            el.removeAttribute("tabindex");
            el.removeAttribute("aria-label");
            await flipCard(i);
            if (--left === 0) { this.setStatus("", false); resolve(); }
          };
          el.addEventListener("click", go);
          el.addEventListener("keydown", go);
        });
        if (chosen[0]) chosen[0].el.focus({ preventScroll: true });
      });
    }

    setStatus(text, isPrompt) {
      this.status.textContent = text;
      this.root.classList.toggle("is-prompting", !!isPrompt);
    }

    // The reading could not be made: gather the deck, dim it and show the message.
    async showError(message) {
      this.trailOff();
      await this.stack(400);
      await this.all(this.cards.map((c) => this.fade(c, 0.35, 500)));
      const el = document.createElement("div");
      el.className = "item is-visible error";
      el.textContent = String(message);
      this.caption.style.removeProperty("--cols");
      this.caption.style.width = "";
      this.caption.replaceChildren(el);
      this.caption.classList.add("is-visible");
      this.root.classList.add("is-failed");
      this.root.setAttribute("aria-label", String(message));
    }

    async loop() {
      await sleep(50); // let layout settle so sizes are known
      while (this.running) {
        if (!this.reduced) {
          await this.stack(250);
          await this.shuffle();
          if (!this.running) break;
          await this.fan();
          await sleep(150);
        } else if (!this.target) {
          await sleep(200);
          continue;
        }
        if (!this.running) break;
        if (this.target) {
          if (this.target.error) await this.showError(this.target.error);
          else await this.showTargets(this.target);
          this.resolveReveal();
          return; // stay on the result until hide()
        }
        await sleep(350); // keep shuffling while the data is still loading
      }
    }

    async destroy() {
      this.running = false;
      this.root.classList.add("is-hidden");
      await sleep(500);
      if (this.fx) this.fx.stop();
      window.removeEventListener("resize", this.center);
      this.root.remove();
    }
  }

  window.TarotLoader = {
    show(opts = {}) {
      if (!current) current = new Loader(opts);
      return current;
    },
    // Flip over the cards decided by the data. Accepts the whole api/tarot.php response
    // ({ user, cards, summary } or { error }), its `cards` array, or a single card.
    // Resolves once the cards are face up (or the error is shown).
    reveal(data, opts = {}) {
      const loader = current || this.show(opts);
      if ("tapToFlip" in opts) loader.tapToFlip = opts.tapToFlip !== false;
      if (opts.onFlip) loader.onFlip = opts.onFlip;
      if (data && typeof data === "object" && !Array.isArray(data) && "error" in data) {
        return loader.requestReveal({ error: data.error || "Something went wrong. Please try again." });
      }
      const cards = data && typeof data === "object" && Array.isArray(data.cards) ? data.cards : data;
      const list = (Array.isArray(cards) ? cards : [cards]).slice(0, 3).map(normalizeCard);
      if (!list.length) throw new Error("TarotLoader.reveal: no cards given");
      return loader.requestReveal(list);
    },
    // End on an error message, e.g. when the request itself fails.
    fail(message, opts = {}) {
      return this.reveal({ error: message }, opts);
    },
    async hide() {
      if (!current) return;
      const l = current;
      current = null;
      await l.destroy();
    },
    cards: MAJOR.map(([file, name]) => ({ file, name })),
  };
})();
