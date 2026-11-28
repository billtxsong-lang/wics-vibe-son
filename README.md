# wics-vibe-son

## Tarot Card-Draw Loading Animation (`tarot-loading`)

A loading screen that draws a tarot card while the page loads: the deck is **shuffled → spread into a fan → one card is picked → flipped over** to reveal a random card from the 22 Major Arcana, with its name shown in English and Chinese. The cycle repeats until loading finishes.

### Preview

Run this from the repository root, then open http://localhost:8000/tarot-loading/ (add `?stay` to keep the animation on screen):

```bash
python3 -m http.server
```

### Usage

```html
<link rel="stylesheet" href="tarot-loading/tarot-loading.css">
<script src="tarot-loading/tarot-loading.js"></script>
<script>
  TarotLoader.show();   // start the animation; optional: { text: "Loading" }
  // ...when loading is done
  TarotLoader.hide();   // fade out and remove
</script>
```

- Plain HTML/CSS/JavaScript with no dependencies or build step.
- Respects the system "reduce motion" setting: only the card flip is shown, without the shuffle and fan.

## Assets

- `assets/tarot/major/` — the 22 Major Arcana of the Rider-Waite-Smith tarot (illustrated by Pamela Colman Smith, 1909), 720px wide, public domain. Source: [mixvlad/TarotCards](https://github.com/mixvlad/TarotCards)
- `assets/tarot/back.png` — card back, an original design made for this project
