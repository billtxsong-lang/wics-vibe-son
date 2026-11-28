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

  // Atmosphere of each card, applied when it is turned over.
  //   bg: sky centre/edge, neb: three nebula clouds, accent: magic circle, light and names,
  //   hue/sat: particle colour, fx: signature effect (embers, mist, starfall, lightning, spin, rays).
  const MOODS = [
    { bg: ["#1d3a4a", "#0c1a2a"], neb: ["#2fa8a0", "#5fb0e8", "#e8d36b"], accent: "#f3e7a0", hue: 55, fx: "starfall" }, // Fool: open sky
    { bg: ["#3a1420", "#14060c"], neb: ["#a8262f", "#6b2fa8", "#e0a030"], accent: "#ffcf6b", hue: 40, fx: "embers" },   // Magician: alchemy
    { bg: ["#141e4a", "#070b24"], neb: ["#1f3fa8", "#4a5fc8", "#8fa8d8"], accent: "#cfd8f0", hue: 220, sat: 50, fx: "mist" }, // High Priestess: veil
    { bg: ["#1e3a26", "#0a1810"], neb: ["#2f8a4a", "#c85f8a", "#e8c06b"], accent: "#f0d8a0", hue: 330, sat: 70, fx: "mist" }, // Empress: garden
    { bg: ["#3a1810", "#160806"], neb: ["#a82f1f", "#6b3a2f", "#c87030"], accent: "#e8b070", hue: 20, fx: "embers" },   // Emperor: fire and stone
    { bg: ["#24164a", "#0c0820"], neb: ["#5f2fa8", "#a8862f", "#2f3fa8"], accent: "#f0d890", hue: 48 },                  // Hierophant: temple gold
    { bg: ["#3a1430", "#160612"], neb: ["#c83f7a", "#e88aa8", "#7a3fc8"], accent: "#ffc8d8", hue: 340, fx: "mist" },     // Lovers: rose
    { bg: ["#122a4a", "#060e1e"], neb: ["#1f5fa8", "#c8a83f", "#2fa8c8"], accent: "#e8d08a", hue: 45, fx: "starfall" },  // Chariot: speed
    { bg: ["#3a2210", "#180c04"], neb: ["#e07a2f", "#c8402f", "#e8c04a"], accent: "#ffd890", hue: 35, fx: "embers" },    // Strength: lion's warmth
    { bg: ["#1c2230", "#080a10"], neb: ["#3a4a6b", "#5f6f8a", "#2f3a5f"], accent: "#c8d0e0", hue: 210, sat: 25, fx: "mist" }, // Hermit: cold solitude
    { bg: ["#24164a", "#0a0a24"], neb: ["#6b2fa8", "#2fa8a0", "#a8862f"], accent: "#e6c46a", hue: 50, fx: "spin" },      // Wheel: turning fate
    { bg: ["#16184a", "#080822"], neb: ["#2f3fa8", "#8a2fa8", "#c8c8e0"], accent: "#e8e0f8", hue: 260, sat: 50 },        // Justice: cool balance
    { bg: ["#0e2a34", "#041016"], neb: ["#1f6b8a", "#3f2fa8", "#6bc8c8"], accent: "#b8e8e8", hue: 185, sat: 50, fx: "mist" }, // Hanged Man: suspension
    { bg: ["#121216", "#040406"], neb: ["#2a2a3a", "#5f1f2f", "#3a3a4a"], accent: "#d8d0c0", hue: 30, sat: 15, fx: "mist" },  // Death: ash
    { bg: ["#2a2240", "#0e0c1c"], neb: ["#e8a05f", "#5f8ae8", "#c87ab0"], accent: "#f8e0b0", hue: 30, sat: 60, fx: "mist" },  // Temperance: dawn
    { bg: ["#2a0608", "#0c0204"], neb: ["#a81f1f", "#5f0f1f", "#e0402f"], accent: "#ff6b4a", hue: 8, fx: "embers" },     // Devil: hellfire
    { bg: ["#1a1a30", "#06060e"], neb: ["#3f3f6b", "#6b2fa8", "#8a8ac8"], accent: "#e8e8ff", hue: 230, sat: 40, fx: "lightning" }, // Tower: storm
    { bg: ["#0e2048", "#040a1e"], neb: ["#1f4fa8", "#2fa8e0", "#8a6bd8"], accent: "#d8f0ff", hue: 200, sat: 60, fx: "starfall" }, // Star: starlight
    { bg: ["#1e1648", "#08061e"], neb: ["#4a2fa8", "#2f4a8a", "#a8a8d8"], accent: "#e0e0ff", hue: 250, sat: 40, fx: "mist" },     // Moon: moonlit fog
    { bg: ["#4a2e10", "#1e1006"], neb: ["#f0b030", "#e06a20", "#ffe080"], accent: "#fff0a0", hue: 48, fx: "rays" },      // Sun: daylight
    { bg: ["#3a2232", "#140a12"], neb: ["#e08aa8", "#e8c05f", "#5f8ae8"], accent: "#fff0d0", hue: 40, fx: "rays" },      // Judgement: trumpet light
    { bg: ["#123a2e", "#06140e"], neb: ["#2fa86b", "#6b2fa8", "#e8c05f"], accent: "#f0e0a0", hue: 140, sat: 60, fx: "starfall" }, // World: cosmos
  ];

  const scriptSrc = document.currentScript && document.currentScript.src;
  const DEFAULT_BASE = scriptSrc ? new URL("../assets/tarot/", scriptSrc).href : "assets/tarot/";
  const DEFAULT_FACES = scriptSrc ? new URL("../assets/cards/", scriptSrc).href : "assets/cards/";
  // Version query bypasses stale CDN 404/image caches when the back changes.
  const CARD_BACK_FILE = "back.png?v=3";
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
      this.mood = null;
      this.bolts = [];
      this.flash = 0;
      this.nextBolt = 0;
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
      const hue = this.mood ? this.mood.hue : 45;
      for (let i = 0; i < n; i++) this.spark(x, y, { speed, size: 2.2, life: 0.8 + Math.random() * 0.8, hue: hue - 8 + Math.random() * 20 });
    }
    // Colour and signature effect of the current card (see MOODS).
    setMood(m) {
      this.mood = { hue: m.hue, sat: m.sat ?? 80, fx: m.fx || null };
      this.parts = this.parts.filter((p) => p.kind === "dust" || p.kind === "spark");
      this.nextBolt = 600;
    }
    spawnMoodParticles(dt) {
      const { W, H } = this, m = this.mood;
      if (!m || !m.fx) return;
      const count = (kind) => this.parts.reduce((n, p) => n + (p.kind === kind), 0);
      if (m.fx === "embers" && Math.random() < dt * 40) {
        this.parts.push({ kind: "ember", x: Math.random() * W, y: H + 5, vx: (Math.random() - 0.5) * 20,
          vy: -(50 + Math.random() * 90), size: 1 + Math.random() * 2, life: 3 + Math.random() * 2, max: 5, wob: Math.random() * 6 });
      }
      if (m.fx === "starfall" && Math.random() < dt * 30) {
        this.parts.push({ kind: "fall", x: Math.random() * W * 1.2, y: -10, vx: -(40 + Math.random() * 60),
          vy: 120 + Math.random() * 140, size: 0.6 + Math.random() * 1.2, life: 6, max: 6 });
      }
      if (m.fx === "mist" && count("mist") < 14) {
        this.parts.push({ kind: "mist", x: Math.random() * W, y: H * (0.3 + Math.random() * 0.8), vx: (Math.random() - 0.5) * 14,
          vy: -(2 + Math.random() * 6), size: 90 + Math.random() * 120, life: 10 + Math.random() * 8, max: 18 });
      }
      if (m.fx === "lightning") {
        this.nextBolt -= dt * 1000;
        if (this.nextBolt <= 0) {
          this.nextBolt = 1800 + Math.random() * 3200;
          const pts = [];
          let x = W * (0.15 + Math.random() * 0.7), y = 0;
          while (y < H * (0.45 + Math.random() * 0.2)) { pts.push([x, y]); x += (Math.random() - 0.5) * 70; y += 20 + Math.random() * 30; }
          pts.push([x, y]);
          this.bolts.push({ pts, life: 0.35 });
          this.flash = 0.35;
        }
      }
    }
    frame(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      const { ctx, W, H } = this;
      const m = this.mood || { hue: 45, sat: 80 };
      ctx.clearRect(0, 0, W, H);

      // Lightning flash lights up the whole sky for a moment.
      if (this.flash > 0) {
        ctx.fillStyle = `rgba(220,225,255,${this.flash * 0.45})`;
        ctx.fillRect(0, 0, W, H);
        this.flash -= dt;
      }
      ctx.globalCompositeOperation = "lighter";

      // Sparkle trails behind moving cards.
      if (this.trail) {
        for (const p of this.trail()) if (Math.random() < 0.5) this.spark(p.x, p.y, { speed: 25, size: 1.3, life: 0.7, hue: m.hue });
      }
      this.spawnMoodParticles(dt);

      // Shooting stars (more often under starry cards).
      this.nextMeteor -= dt * 1000;
      if (this.nextMeteor <= 0) {
        this.nextMeteor = m.fx === "starfall" ? 700 + Math.random() * 1200 : 2200 + Math.random() * 3500;
        const fromLeft = Math.random() < 0.5;
        this.meteors.push({ x: fromLeft ? Math.random() * W * 0.5 : W * (0.5 + Math.random() * 0.5), y: Math.random() * H * 0.35,
          vx: (fromLeft ? 1 : -1) * (500 + Math.random() * 300), vy: 220 + Math.random() * 120, life: 0.9 });
      }
      this.meteors = this.meteors.filter((mt) => (mt.life -= dt) > 0);
      for (const mt of this.meteors) {
        mt.x += mt.vx * dt; mt.y += mt.vy * dt;
        const tx = mt.x - mt.vx * 0.12, ty = mt.y - mt.vy * 0.12;
        const g = ctx.createLinearGradient(mt.x, mt.y, tx, ty);
        g.addColorStop(0, `hsla(${m.hue},70%,90%,${Math.min(1, mt.life * 1.5)})`);
        g.addColorStop(1, `hsla(${m.hue},70%,90%,0)`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(mt.x, mt.y); ctx.lineTo(tx, ty); ctx.stroke();
      }

      // Lightning bolts.
      this.bolts = this.bolts.filter((bt) => (bt.life -= dt) > 0);
      for (const bt of this.bolts) {
        for (const [w, a] of [[7, 0.25], [2, 1]]) {
          ctx.strokeStyle = `rgba(235,235,255,${a * bt.life / 0.35})`;
          ctx.lineWidth = w;
          ctx.beginPath();
          bt.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.stroke();
        }
      }

      // Dust, sparks and mood particles.
      let dust = 0;
      this.parts = this.parts.filter((p) => {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind === "dust") {
          dust++;
          p.phase += dt * 2;
          if (p.y < -10) return false;
          const tw = 0.35 + 0.35 * Math.sin(p.phase);
          this.glow(p.x, p.y, p.size, `hsla(${m.hue},${m.sat}%,75%,${tw})`);
          return true;
        }
        p.life -= dt;
        if (p.life <= 0 || p.y > H + 20) return false;
        const k = Math.max(0, p.life / p.max);
        if (p.kind === "spark") {
          p.vy += 40 * dt; p.vx *= 0.98; p.vy *= 0.98;
          this.glow(p.x, p.y, p.size * (0.6 + k), `hsla(${p.hue},90%,${60 + 25 * k}%,${k})`);
        } else if (p.kind === "ember") {
          p.wob += dt * 3; p.x += Math.sin(p.wob) * 0.6;
          this.glow(p.x, p.y, p.size, `hsla(${m.hue + Math.random() * 15},95%,${55 + 20 * k}%,${Math.min(1, k * 1.6)})`);
        } else if (p.kind === "fall") {
          ctx.strokeStyle = `hsla(${m.hue},60%,90%,${0.8 * Math.min(1, k * 2)})`;
          ctx.lineWidth = p.size;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); ctx.stroke();
        } else if (p.kind === "mist") {
          const fade = Math.min(1, k * 3, (p.max - p.life) / 2);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
          g.addColorStop(0, `hsla(${m.hue},${Math.min(m.sat, 40)}%,80%,${0.07 * fade})`);
          g.addColorStop(1, `hsla(${m.hue},${Math.min(m.sat, 40)}%,80%,0)`);
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        }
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


  // -------------------------------------------------------------------------
  // Sound design, all synthesized (no audio files):
  //  - an ambient occult bed that plays throughout: breathing drone, faint choir,
  //    drifting wind, airy shimmer and an occasional low singing bowl;
  //  - card sounds made of "paper" only: riffle, slide, flick and landing — no chimes.
  // -------------------------------------------------------------------------
  let sharedSound = null;

  class TarotSound {
    constructor() {
      this.supported = !!(window.AudioContext || window.webkitAudioContext);
      this.ctx = null;
      this.master = null;
      this.noiseBufferCache = null;
      this.musicRequested = false;
      this.musicStarted = false;
      this.musicBus = null;
      this.musicReverb = null;
      this.musicNodes = [];
      this.musicTimer = null;
      this.musicStartTimer = null;
      this.musicPhraseCount = 0;
      this.violin = null;
      this.enabled = true;
      try { this.enabled = localStorage.getItem("tarot-sound") !== "off"; } catch (e) {}
      if (this.supported) {
        this.resumeHandler = () => this.resume();
        window.addEventListener("pointerdown", this.resumeHandler, { passive: true });
        window.addEventListener("keydown", this.resumeHandler);
      }
    }

    ensure() {
      if (!this.supported) return null;
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = this.enabled ? 0.7 : 0.0001;
          if (this.ctx.createDynamicsCompressor) {
            const comp = this.ctx.createDynamicsCompressor();
            comp.threshold.value = -18;
            comp.knee.value = 18;
            comp.ratio.value = 4;
            comp.attack.value = 0.003;
            comp.release.value = 0.25;
            this.master.connect(comp);
            comp.connect(this.ctx.destination);
          } else {
            this.master.connect(this.ctx.destination);
          }
        } catch (e) {
          this.supported = false;
          return null;
        }
      }
      return this.ctx;
    }

    resume() {
      if (!this.supported) return;
      const ctx = this.ensure();
      if (!ctx) return;
      if (ctx.state === "suspended") {
        ctx.resume().then(() => {
          if (this.musicRequested && this.enabled) this.beginMusic();
        }).catch(() => {});
      } else if (this.musicRequested && this.enabled) {
        this.beginMusic();
      }
    }

    active() {
      if (!this.enabled) return null;
      const ctx = this.ensure();
      if (!ctx) return null;
      if (ctx.state !== "running") {
        ctx.resume().catch(() => {});
        return null;
      }
      return ctx;
    }

    setEnabled(on) {
      this.enabled = !!on;
      try { localStorage.setItem("tarot-sound", this.enabled ? "on" : "off"); } catch (e) {}
      window.dispatchEvent(new CustomEvent("tarot-sound", { detail: { enabled: this.enabled } }));
      if (this.enabled) {
        this.resume();
        if (this.ctx && this.master) {
          this.master.gain.cancelScheduledValues(this.ctx.currentTime);
          this.master.gain.setTargetAtTime(0.7, this.ctx.currentTime, 0.05);
        }
        if (this.musicRequested) this.startMusic();
      } else if (this.ctx && this.master) {
        this.master.gain.cancelScheduledValues(this.ctx.currentTime);
        this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.03);
        this.stopViolin(0.2);
        this.haltMusic();
      }
      return this.enabled;
    }

    toggle() { return this.setEnabled(!this.enabled); }

    makeImpulse(seconds = 3.6, decay = 2.4) {
      const ctx = this.ctx;
      const length = Math.floor(ctx.sampleRate * seconds);
      const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
        }
      }
      return impulse;
    }

    setupMusicBus() {
      const ctx = this.ctx;
      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0.0001;
      this.musicBus.connect(this.master);
      if (ctx.createConvolver) {
        this.musicReverb = ctx.createGain();
        this.musicReverb.gain.value = 0.52;
        const conv = ctx.createConvolver();
        conv.buffer = this.makeImpulse(3.6, 2.5);
        this.musicBus.connect(this.musicReverb);
        this.musicReverb.connect(conv);
        conv.connect(this.master);
        this.musicConv = conv;
      }
    }

    musicOut(pan = 0) {
      const ctx = this.ctx;
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, pan));
        p.connect(this.musicBus);
        return p;
      }
      return this.musicBus;
    }

    // Where a one-off sound goes: into the reverberant music bus, or dry to the master.
    out(pan = 0, wet = false) {
      return wet && this.musicBus ? this.musicOut(pan) : this.pan(pan);
    }

    // Singing bowl: inharmonic partials, each a slightly detuned pair so it slowly beats.
    bowl(freq, { delay = 0, gain = 0.03, pan = 0, decay = 7, wet = true } = {}) {
      const ctx = this.active();
      if (!ctx) return;
      const t = ctx.currentTime + Math.max(0.002, delay);
      const out = this.out(pan, wet);
      [[1, 1], [2.71, 0.38], [5.12, 0.12]].forEach(([mult, level]) => {
        [-0.35, 0.35].forEach((beat) => {
          const osc = ctx.createOscillator();
          osc.type = "sine";
          osc.frequency.value = freq * mult + beat * mult;
          const env = ctx.createGain();
          env.gain.setValueAtTime(0.0001, t);
          env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * level * 0.5), t + 0.03);
          env.gain.exponentialRampToValueAtTime(0.0001, t + decay / mult ** 0.35);
          osc.connect(env);
          env.connect(out);
          osc.start(t);
          osc.stop(t + decay + 0.1);
        });
      });
      // the soft felt mallet
      this.noiseHit({ delay, duration: 0.03, freq: 600, q: 0.7, gain: gain * 0.35, pan, type: "lowpass" });
    }

    // A breath of wind that rises and falls (used now and then in the bed).
    whisper(delay = 0) {
      const ctx = this.active();
      if (!ctx || !this.musicBus) return;
      const t = ctx.currentTime + Math.max(0.002, delay);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer();
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 2.2;
      f.frequency.setValueAtTime(420, t);
      f.frequency.exponentialRampToValueAtTime(1300, t + 2.6);
      f.frequency.exponentialRampToValueAtTime(500, t + 5);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.014, t + 2.4);
      env.gain.linearRampToValueAtTime(0.0001, t + 5);
      src.connect(f);
      f.connect(env);
      env.connect(this.musicOut((Math.random() - 0.5) * 1.2));
      src.start(t);
      src.stop(t + 5.1);
    }

    // Continuous layers: drone, choir, wind and air. Kept in musicNodes so they can be stopped.
    startDrone(ctx) {
      const nodes = [];
      const lfo = (rate, depth, target) => {
        const o = ctx.createOscillator();
        o.frequency.value = rate;
        const g = ctx.createGain();
        g.gain.value = depth;
        o.connect(g);
        g.connect(target);
        o.start();
        nodes.push(o, g);
      };

      // Deep drone on D with its open fifth, breathing through a slowly moving filter.
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.value = 230;
      droneFilter.Q.value = 0.7;
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.06;
      droneFilter.connect(droneGain);
      droneGain.connect(this.musicBus);
      nodes.push(droneFilter, droneGain);
      [[36.71, "sine", 0.55, 0], [73.42, "sine", 0.38, -3], [73.42, "triangle", 0.1, 4], [110, "sine", 0.16, 2]]
        .forEach(([freq, type, level, detune]) => {
          const osc = ctx.createOscillator();
          osc.type = type;
          osc.frequency.value = freq;
          osc.detune.value = detune;
          const g = ctx.createGain();
          g.gain.value = level;
          osc.connect(g);
          g.connect(droneFilter);
          osc.start();
          nodes.push(osc, g);
        });
      lfo(0.035, 70, droneFilter.frequency);
      lfo(0.07, 0.015, droneGain.gain);

      // Faint choir: an open D–A–C–E chord through an "ah" vowel filter, each voice swelling on its own.
      const vowel = ctx.createBiquadFilter();
      vowel.type = "bandpass";
      vowel.frequency.value = 820;
      vowel.Q.value = 3.5;
      const choirTone = ctx.createBiquadFilter();
      choirTone.type = "lowpass";
      choirTone.frequency.value = 1500;
      vowel.connect(choirTone);
      choirTone.connect(this.musicBus);
      nodes.push(vowel, choirTone);
      [[146.83, -0.4], [220, 0.3], [261.63, -0.15], [329.63, 0.45]].forEach(([freq, pan], i) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = freq;
        osc.detune.value = (Math.random() - 0.5) * 10;
        lfo(4.2 + i * 0.3, 3, osc.detune); // slight vocal vibrato
        const g = ctx.createGain();
        g.gain.value = 0.012;
        lfo(0.045 + i * 0.017, 0.011, g.gain); // slow independent swells
        const out = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        osc.connect(g);
        if (out) { out.pan.value = pan; g.connect(out); out.connect(vowel); nodes.push(out); } else g.connect(vowel);
        osc.start();
        nodes.push(osc, g);
      });

      // Wind drifting between low and mid.
      const wind = ctx.createBufferSource();
      wind.buffer = this.noiseBuffer();
      wind.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 620;
      windFilter.Q.value = 0.9;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.011;
      wind.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(this.musicBus);
      wind.start();
      lfo(0.04, 280, windFilter.frequency);
      lfo(0.06, 0.006, windGain.gain);
      nodes.push(wind, windFilter, windGain);

      // Thin high air, barely there.
      const air = ctx.createBufferSource();
      air.buffer = this.noiseBuffer();
      air.loop = true;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = "highpass";
      airFilter.frequency.value = 7000;
      const airGain = ctx.createGain();
      airGain.gain.value = 0.0025;
      air.connect(airFilter);
      airFilter.connect(airGain);
      airGain.connect(this.musicBus);
      air.start(0, 0.7);
      lfo(0.1, 0.0018, airGain.gain);
      nodes.push(air, airFilter, airGain);

      this.musicNodes.push(...nodes);
    }

    // Now and then: a low singing bowl, sometimes with a breath of wind.
    musicPhrase() {
      if (!this.musicStarted || !this.enabled) return;
      this.musicPhraseCount++;
      const roots = [73.42, 110, 98, 146.83]; // D2, A2, G2, D3
      this.bowl(roots[Math.floor(Math.random() * roots.length)], {
        gain: 0.022 + Math.random() * 0.01, pan: (Math.random() - 0.5) * 0.8, decay: 8,
      });
      if (this.musicPhraseCount % 3 === 0) this.whisper(1.5);
      this.musicTimer = setTimeout(() => this.musicPhrase(), 8000 + Math.random() * 7000);
    }

    beginMusic() {
      if (this.musicStarted || !this.musicRequested || !this.enabled) return;
      const ctx = this.active();
      if (!ctx) return;
      this.musicStarted = true;
      this.setupMusicBus();
      const now = ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setValueAtTime(0.0001, now);
      this.musicBus.gain.exponentialRampToValueAtTime(0.62, now + 4);
      this.startDrone(ctx);
      this.musicPhraseCount = 0;
      this.musicStartTimer = setTimeout(() => this.musicPhrase(), 2500);
    }

    startMusic() {
      this.musicRequested = true;
      if (!this.enabled) return;
      const ctx = this.ensure();
      if (!ctx) return;
      if (ctx.state !== "running") {
        ctx.resume().then(() => {
          if (this.musicRequested && this.enabled) this.beginMusic();
        }).catch(() => {});
        return;
      }
      this.beginMusic();
    }

    haltMusic() {
      this.musicStarted = false;
      clearTimeout(this.musicStartTimer);
      clearTimeout(this.musicTimer);
      this.musicStartTimer = null;
      this.musicTimer = null;
      const ctx = this.ctx;
      const bus = this.musicBus;
      const reverb = this.musicReverb;
      const conv = this.musicConv;
      const nodes = this.musicNodes.slice();
      this.musicBus = null;
      this.musicReverb = null;
      this.musicConv = null;
      this.musicNodes = [];
      if (!ctx) return;
      const now = ctx.currentTime;
      if (bus) {
        bus.gain.cancelScheduledValues(now);
        bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
        bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
      }
      nodes.forEach((node) => {
        try { if (node.stop) node.stop(now + 0.75); } catch (e) {}
      });
      setTimeout(() => {
        nodes.forEach((node) => { try { node.disconnect(); } catch (e) {} });
        if (bus) { try { bus.disconnect(); } catch (e) {} }
        if (reverb) { try { reverb.disconnect(); } catch (e) {} }
        if (conv) { try { conv.disconnect(); } catch (e) {} }
      }, 1100);
    }

    stopMusic() {
      this.musicRequested = false;
      this.haltMusic();
    }

    noiseBuffer() {
      if (this.noiseBufferCache) return this.noiseBufferCache;
      const ctx = this.ctx;
      const length = Math.floor(ctx.sampleRate * 2);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBufferCache = buffer;
      return buffer;
    }

    pan(value = 0) {
      if (this.ctx.createStereoPanner) {
        const p = this.ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, value));
        p.connect(this.master);
        return p;
      }
      return this.master;
    }

    noiseHit({ delay = 0, duration = 0.06, freq = 1600, q = 1, gain = 0.03, pan = 0, sweep = 0, type = "bandpass" } = {}) {
      const ctx = this.active();
      if (!ctx) return;
      const t = ctx.currentTime + Math.max(0.002, delay);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer();
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(freq, t);
      filter.Q.value = q;
      if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(40, sweep), t + duration);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.pan(pan));
      src.start(t, Math.random() * 1.2, duration);
      src.stop(t + duration + 0.03);
    }

    tone({ delay = 0, freq = 440, slide = 0, duration = 0.4, gain = 0.025, pan = 0, type = "sine" } = {}) {
      const ctx = this.active();
      if (!ctx) return;
      const t = ctx.currentTime + Math.max(0.002, delay);
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + duration);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(env);
      env.connect(this.pan(pan));
      osc.start(t);
      osc.stop(t + duration + 0.04);
    }

    // A recorded solo violin over the bed (used on the reading page). Fades in slowly,
    // pulls the bed down to make room, plays once, then fades out and lets the bed return.
    playViolin(url, { level = 1.15, fadeIn = 4, duck = 0.3 } = {}) {
      const ctx = this.active();
      if (!ctx || this.violin) return;
      const el = new Audio(url);
      el.preload = "auto";
      let source;
      try { source = ctx.createMediaElementSource(el); } catch (e) { return; }
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      source.connect(gain);
      gain.connect(this.master);
      if (this.musicReverb) gain.connect(this.musicReverb); // a little of the same hall
      const v = { el, source, gain };
      this.violin = v;
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(level, now + fadeIn);
      this.duckMusic(duck, 3);
      el.addEventListener("ended", () => this.stopViolin(0.1));
      el.play().catch(() => this.stopViolin(0.1));
    }

    stopViolin(fade = 1.5) {
      const v = this.violin;
      if (!v) return;
      this.violin = null;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      v.gain.gain.cancelScheduledValues(now);
      v.gain.gain.setValueAtTime(Math.max(0.0001, v.gain.gain.value), now);
      v.gain.gain.exponentialRampToValueAtTime(0.0001, now + fade);
      this.duckMusic(1, Math.max(2, fade * 1.5));
      setTimeout(() => {
        v.el.pause();
        try { v.source.disconnect(); v.gain.disconnect(); } catch (e) {}
      }, fade * 1000 + 100);
    }

    // Lower (or restore, with 1) the ambient bed relative to its normal level.
    duckMusic(amount, seconds) {
      if (!this.ctx || !this.musicBus) return;
      const g = this.musicBus.gain, now = this.ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.exponentialRampToValueAtTime(Math.max(0.0001, 0.62 * amount), now + seconds);
    }

    // Riffle shuffle: a fast, accelerating flutter of card edges over a soft swish.
    riffle(round = 0, strength = 1) {
      const ctx = this.active();
      if (!ctx) return;
      const n = strength > 0.6 ? 16 : 9;
      for (let i = 0; i < n; i++) {
        const x = i / n;
        this.noiseHit({
          delay: 0.03 + 0.36 * (1 - Math.pow(1 - x, 1.7)),
          duration: 0.012 + Math.random() * 0.012,
          freq: 2600 + Math.random() * 2200,
          q: 1.6,
          gain: (0.02 + Math.random() * 0.016) * strength,
          pan: (i % 2 ? 1 : -1) * (0.25 + Math.random() * 0.25),
        });
      }
      this.noiseHit({ delay: 0.02, duration: 0.42, freq: 1100, q: 0.6, gain: 0.012 * strength, sweep: 2600, type: "lowpass" });
      // the deck squaring up on the table
      this.noiseHit({ delay: 0.44, duration: 0.05, freq: 1600, q: 0.7, gain: 0.028 * strength });
      this.tone({ delay: 0.44, freq: 110, slide: 70, duration: 0.07, gain: 0.014 * strength });
    }

    // Spreading the fan: cards sliding across cloth.
    fan() {
      this.noiseHit({ delay: 0.02, duration: 0.55, freq: 900, q: 0.7, gain: 0.022, pan: -0.35, sweep: 3000 });
      this.noiseHit({ delay: 0.12, duration: 0.45, freq: 1400, q: 0.9, gain: 0.014, pan: 0.35, sweep: 3400 });
      for (let i = 0; i < 6; i++) {
        this.noiseHit({ delay: 0.06 + i * 0.07, duration: 0.012, freq: 3000 + Math.random() * 1500, q: 1.5, gain: 0.008, pan: -0.5 + i * 0.2 });
      }
    }

    // Cards drawn from the fan: a slide, then a low singing bowl.
    select(count = 3) {
      const ctx = this.active();
      if (!ctx) return;
      this.noiseHit({ delay: 0.02, duration: 0.28, freq: 1500, q: 0.8, gain: 0.022, sweep: 3800 });
      this.bowl(73.42, { delay: 0.12, gain: 0.034, decay: 6 });
    }

    // Turning a card over: edge flick, the air of the turn, a little paper flutter,
    // then the card landing softly on cloth. Reversed cards land a little duller.
    flip(target, index = 0) {
      const ctx = this.active();
      if (!ctx) return;
      const reversed = !target.upright;
      const pan = (index - 1) * 0.3;
      this.noiseHit({ delay: 0.005, duration: 0.018, freq: 3800, q: 2, gain: 0.045, pan });
      this.noiseHit({ delay: 0.03, duration: 0.26, freq: 1100, q: 0.8, gain: 0.03, pan, sweep: 3400 });
      for (let k = 0; k < 3; k++) {
        this.noiseHit({ delay: 0.12 + k * 0.05, duration: 0.015, freq: 2800 + Math.random() * 1200, q: 1.5, gain: 0.012, pan });
      }
      this.noiseHit({ delay: 0.6, duration: 0.06, freq: reversed ? 900 : 1400, q: 0.6, gain: 0.05, pan });
      this.tone({ delay: 0.6, freq: 95, slide: 60, duration: 0.09, gain: 0.02, pan });
      if (reversed) this.bowl(55, { delay: 0.7, gain: 0.014, decay: 5, pan });
    }

    // All cards revealed: two low bowls and a rising breath.
    complete() {
      this.bowl(146.83, { delay: 0.05, gain: 0.03, decay: 9, pan: -0.2 });
      this.bowl(110, { delay: 0.35, gain: 0.024, decay: 9, pan: 0.2 });
      this.noiseHit({ delay: 0.1, duration: 1.6, freq: 500, q: 1.4, gain: 0.012, sweep: 1200 });
    }

    // Something went wrong: an uneasy pair of low bowls.
    error() {
      this.bowl(77.78, { delay: 0.02, gain: 0.03, decay: 5 });
      this.bowl(110, { delay: 0.25, gain: 0.02, decay: 5 });
      this.noiseHit({ delay: 0.04, duration: 0.5, freq: 900, q: 0.6, gain: 0.014, sweep: 300 });
    }

    // Buttons: a soft paper tick.
    click() {
      this.noiseHit({ delay: 0.005, duration: 0.02, freq: 3200, q: 1.4, gain: 0.025 });
      this.noiseHit({ delay: 0.01, duration: 0.04, freq: 900, q: 0.7, gain: 0.012, type: "lowpass" });
    }
  }

  function getSound() {
    if (!sharedSound) sharedSound = new TarotSound();
    return sharedSound;
  }

  // Background layers shared by the loader and the reading page:
  // twinkling stars, nebula clouds, zodiac magic circle, particle canvas, light rays.
  function buildBackdrop(root) {
    root.classList.add("tarot-scene");
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 40; i++) {
      const s = document.createElement("span");
      s.className = "tarot-loader__star";
      s.style.left = Math.random() * 100 + "%";
      s.style.top = Math.random() * 100 + "%";
      s.style.animationDelay = (Math.random() * 3).toFixed(2) + "s";
      frag.appendChild(s);
    }
    const nebula = document.createElement("div");
    nebula.className = "tarot-fx-nebula";
    nebula.innerHTML = "<i></i><i></i><i></i>";
    const circle = document.createElement("div");
    circle.className = "tarot-fx-circle";
    circle.innerHTML = magicCircleSVG();
    const canvas = document.createElement("canvas");
    canvas.className = "tarot-fx-canvas";
    const rays = document.createElement("div");
    rays.className = "tarot-fx-rays";
    frag.append(nebula, circle, canvas, rays);
    root.prepend(frag);
    return { circle, canvas, rays };
  }

  // Set a scene's colours and effects to a card's mood; `null` restores the default sky.
  function setSceneMood(root, fx, target) {
    const st = root.style;
    if (!target) {
      ["--bg1", "--bg2", "--neb1", "--neb2", "--neb3", "--accent"].forEach((v) => st.removeProperty(v));
      root.dataset.mood = "";
      root.classList.remove("mood-reversed");
      if (fx) fx.setMood({ hue: 45, sat: 80, fx: null });
      return;
    }
    const m = MOODS[target.id];
    st.setProperty("--bg1", m.bg[0]);
    st.setProperty("--bg2", m.bg[1]);
    m.neb.forEach((c, i) => st.setProperty("--neb" + (i + 1), c));
    st.setProperty("--accent", m.accent);
    root.dataset.mood = m.fx || "";
    root.classList.toggle("mood-reversed", !target.upright);
    if (fx) fx.setMood({ hue: m.hue, sat: target.upright ? m.sat : (m.sat ?? 80) * 0.5, fx: m.fx });
  }

  class Loader {
    constructor(opts) {
      this.base = (opts.assetsBase || DEFAULT_BASE).replace(/\/?$/, "/");
      this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.facesBase = (opts.facesBase || DEFAULT_FACES).replace(/\/?$/, "/");
      this.running = true;
      this.target = null;
      this.tapToFlip = opts.tapToFlip !== false; // default: the user turns the cards over
      this.moodsOff = opts.moods === false;      // default: each card changes the atmosphere
      this.continueLabel = opts.continueLabel || ""; // optional button after the last card
      this.onFlip = opts.onFlip || null;
      this.sound = getSound();
      this.soundCues = 0;
      this.sound.resume(); // show() is normally called from a user gesture
      this.sound.startMusic();
      this.build(opts.text || "Drawing your card");
      this.loop();
    }

    build(text) {
      const root = document.createElement("div");
      root.className = "tarot-loader";
      root.setAttribute("role", "status");
      root.setAttribute("aria-live", "polite");

      const backdrop = buildBackdrop(root);
      this.circle = backdrop.circle;
      this.canvas = backdrop.canvas;
      this.rays = backdrop.rays;

      const stage = document.createElement("div");
      stage.className = "tarot-loader__stage";
      root.appendChild(stage);

      this.cards = [];
      for (let i = 0; i < DECK_SIZE; i++) {
        const el = document.createElement("div");
        el.className = "tarot-card";
        el.innerHTML =
          '<div class="tarot-card__face tarot-card__back"><img alt="" src="' + this.base + CARD_BACK_FILE + '"></div>' +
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

      if (this.sound.supported) {
        const soundBtn = document.createElement("button");
        soundBtn.type = "button";
        soundBtn.className = "tarot-loader__sound";
        const syncSound = () => {
          soundBtn.textContent = this.sound.enabled ? "Sound on" : "Sound off";
          soundBtn.setAttribute("aria-pressed", String(this.sound.enabled));
          soundBtn.setAttribute("aria-label", this.sound.enabled ? "Mute sound effects" : "Enable sound effects");
        };
        soundBtn.addEventListener("click", (event) => {
          event.stopPropagation();
          const on = this.sound.toggle();
          syncSound();
          if (on) this.sound.click();
        });
        syncSound();
        root.appendChild(soundBtn);
      }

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
      this.soundCues++;
      const level = this.soundCues <= 2 ? 1 : 0.38;
      this.trailOn([this.cards[0], this.cards[this.cards.length - 1]]);
      for (let round = 0; round < 2 && this.running; round++) {
        this.sound.riffle(round, level);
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
      this.sound.fan();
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
      this.sound.select(n);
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
        this.sound.flip(targets[i], i);
        this.root.classList.add("is-flipping");
        setTimeout(() => this.applyMood(targets[i]), 250);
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
      this.sound.complete();
      this.root.setAttribute("aria-label", "Your cards: " + targets.map((t) =>
        (t.slot ? t.slot + ": " : "") + MAJOR[t.id][1] + (t.upright ? "" : " (reversed)")).join(", "));
      if (this.continueLabel) await this.waitForContinue(this.continueLabel);
    }

    // Button under the revealed cards; resolves when the user is ready to move on.
    waitForContinue(label) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tarot-loader__continue";
      btn.textContent = label;
      this.root.appendChild(btn);
      requestAnimationFrame(() => btn.classList.add("is-visible"));
      setTimeout(() => btn.focus({ preventScroll: true }), 400);
      return new Promise((resolve) => btn.addEventListener("click", () => {
        btn.disabled = true;
        this.sound.click();
        resolve();
      }, { once: true }));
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

    // Shift the whole scene to the atmosphere of a card. Reversed cards are dimmer and greyer.
    applyMood(target) {
      if (this.moodsOff) return;
      setSceneMood(this.root, this.fx, target);
    }

    setStatus(text, isPrompt) {
      this.status.textContent = text;
      this.root.classList.toggle("is-prompting", !!isPrompt);
    }

    // The reading could not be made: gather the deck, dim it and show the message.
    async showError(message) {
      this.sound.error();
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
    // Draw the same starry background inside `el` (e.g. behind the reading page).
    // Returns { setMood(card | null), destroy() }; a card is anything reveal() accepts.
    createScene(el) {
      const backdrop = buildBackdrop(el);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const fx = reduced ? null : new Fx(backdrop.canvas);
      return {
        setMood(card) { setSceneMood(el, fx, card == null ? null : normalizeCard(card)); },
        destroy() {
          if (fx) fx.stop();
          el.querySelectorAll(":scope > .tarot-loader__star, :scope > .tarot-fx-nebula, :scope > .tarot-fx-circle, :scope > .tarot-fx-canvas, :scope > .tarot-fx-rays")
            .forEach((n) => n.remove());
        },
      };
    },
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
      if (opts.continueLabel) loader.continueLabel = opts.continueLabel;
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
    sound: getSound(),
  };
})();
