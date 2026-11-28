/*
 * Tarot card-draw loading animation.
 *
 *   TarotLoader.show();            // shows the overlay and loops: shuffle -> fan -> pick -> flip
 *   TarotLoader.show({ text: "Loading" });   // custom status text
 *   await TarotLoader.hide();      // fades out and removes it
 *
 * Needs tarot-loading.css. Images are read from ../assets/tarot/ relative to this script,
 * or from the `assetsBase` option.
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
  const DECK_SIZE = 9;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  let current = null; // the running loader instance

  class Loader {
    constructor(opts) {
      this.base = (opts.assetsBase || DEFAULT_BASE).replace(/\/?$/, "/");
      this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.running = true;
      this.lastPick = -1;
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

      this.root = root;
      this.stage = stage;
      document.body.appendChild(root);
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

    pickCard() {
      let i;
      do { i = Math.floor(Math.random() * MAJOR.length); } while (i === this.lastPick && MAJOR.length > 1);
      this.lastPick = i;
      return MAJOR[i];
    }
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
    }

    async fan() {
      const n = this.cards.length;
      const R = this.h * 1.25;
      const spread = 56; // total degrees
      this.cards.forEach((c, i) => { c.el.style.zIndex = i; });
      await this.all(this.cards.map((c, i) => {
        const a = -spread / 2 + (spread * i) / (n - 1);
        const rad = (a * Math.PI) / 180;
        return this.move(c, {
          x: R * Math.sin(rad), y: R * (1 - Math.cos(rad)) + this.h * 0.1, rot: a,
        }, 480, { delay: i * 25, easing: "cubic-bezier(.2,.8,.2,1)" });
      }));
    }

    async reveal() {
      const k = Math.floor(Math.random() * this.cards.length);
      const chosen = this.cards[k];
      const [file, name] = this.pickCard();
      const numeral = ROMAN[parseInt(file, 10)];
      const imgReady = this.loadImage(chosen.img, this.base + "major/" + file + ".jpg");

      // Lift the chosen card out of the fan.
      chosen.el.style.zIndex = 200;
      await this.move(chosen, { y: chosen.s.y - this.h * 0.28 }, 260, { easing: "ease-out" });
      chosen.el.classList.add("is-chosen");

      // Others gather behind the chosen card and dim; chosen comes to center.
      const others = this.cards.filter((c) => c !== chosen);
      await this.all([
        ...others.map((c, i) => this.move(c, { x: 0, y: this.h * 0.02 - i * 1.2, rot: 0, sc: 0.9 }, 500, { delay: i * 15 })),
        ...others.map((c) => this.fade(c, 0.15, 500)),
        this.move(chosen, { x: 0, y: -this.h * 0.08, rot: 0, sc: 1.2 }, 520, { easing: "cubic-bezier(.2,.8,.2,1)" }),
      ]);

      await imgReady;
      if (!this.running) return;

      // Flip.
      await this.move(chosen, { ry: 180, sc: 1.28 }, 720, { easing: "cubic-bezier(.45,.05,.3,1)" });
      this.caption.innerHTML = `<div class="num">${numeral}</div><div class="name">${name}</div>`;
      this.caption.classList.add("is-visible");
      this.root.setAttribute("aria-label", `You drew ${name}`);
      await sleep(1700);

      // Put it back.
      this.caption.classList.remove("is-visible");
      await this.move(chosen, { ry: 0, sc: 1 }, 450);
      chosen.el.classList.remove("is-chosen");
      await this.all(others.map((c) => this.fade(c, 1, 300)));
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
        }
        if (!this.running) break;
        await this.reveal();
        if (!this.running) break;
        if (this.reduced) await sleep(400);
      }
    }

    async destroy() {
      this.running = false;
      this.root.classList.add("is-hidden");
      await sleep(500);
      this.root.remove();
    }
  }

  window.TarotLoader = {
    show(opts = {}) {
      if (!current) current = new Loader(opts);
      return current;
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
