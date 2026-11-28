# wics-vibe-son

## Tarot Card-Draw Loading Animation (`tarot-loading`)

A loading screen that draws a tarot card while the page loads: the deck is **shuffled → spread into a fan → one card is picked → flipped over** to reveal a random card from the 22 Major Arcana, with its number and name shown below it. The cycle repeats until loading finishes.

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
- `assets/cards/00.webp` … `21.webp` — 600×1000 WebP card faces used by the tarot API, converted from the Major Arcana images above

## GitHub Tarot Reading API

The PHP backend accepts a GitHub username or profile URL and returns three tarot
cards (past / present / future) as JSON. It uses real GitHub data to score all 22
Major Arcana cards, caches results for 24 hours, and writes each reading through
SiliconFlow. If the model is unavailable or returns invalid JSON, the deck's
built-in roasts are used instead. Card roasts, summaries, and API error messages
are written in English; use `name_en` when rendering an English UI.

### Setup

```bash
cp api/config.example.php api/config.php
```

Fill in `GITHUB_TOKEN` and `SILICONFLOW_API_KEY` in `api/config.php`. The local
config file is git-ignored. PHP 7.4+ with the cURL, JSON and mbstring extensions
is required. The API needs a PHP-capable host; it will not run on GitHub Pages.

```bash
php -S 127.0.0.1:8080 -t .
```

### Request

```bash
curl -X POST http://127.0.0.1:8080/api/tarot.php \
  -H 'Content-Type: application/json' \
  -d '{"github_id":"billtxsong-lang","tz_offset":480}'
```

`github_id` may also be a profile URL such as
`https://github.com/billtxsong-lang`. `tz_offset` is the user's UTC offset in
minutes and defaults to `480`.

### Response

```json
{
  "user": {"id": "billtxsong-lang", "avatar": "https://...", "joined_years": 1.2},
  "cards": [
    {"slot": "past", "card_id": 0, "is_upright": false, "roast": "..."},
    {"slot": "present", "card_id": 15, "is_upright": false, "roast": "..."},
    {"slot": "future", "card_id": 17, "is_upright": true, "roast": "..."}
  ],
  "summary": "..."
}
```
