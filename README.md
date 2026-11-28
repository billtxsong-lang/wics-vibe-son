# wics-vibe-son

Built by Song Tianxiang and Li Xinrui.

## Tarot Card-Draw Loading Animation (`tarot-loading`)

A loading screen for the reading. While the data loads, the deck keeps **shuffling and spreading into a fan**. When the result arrives, **exactly the cards the data decided** are dealt face down — nothing on screen is chosen at random — and the user **taps each card to turn it over** (click, tap, or Enter/Space). Reversed cards land upside down, and each card shows its position, number and name.

The scene is built to feel mysterious rather than plain:

- a slowly rotating zodiac magic circle (zodiac signs, planets, hexagram) behind the deck, glowing brighter when cards are picked
- drifting nebula clouds, rising gold dust and occasional shooting stars
- sparkle trails while the cards shuffle and fan out
- **every card has its own atmosphere**: when a card turns over, the sky, nebula, magic circle and light shift to that card's colours, with a signature effect for many cards — lightning for The Tower, embers for The Devil and The Magician, falling stars for The Star, mist for The Moon, bright rays for The Sun. Reversed cards make the scene dimmer and greyer. Pass `{ moods: false }` to `show()` to keep the default colours
- cards waiting to be turned over glow and lift on hover; a ring of light when a card is chosen, a flash and burst of sparks as each card turns face up, and rotating light rays behind the revealed cards
- **occult sound, generated live** by the Web Audio API (no audio files). A quiet ambient bed plays for the whole visit — entry, shuffle and reading: a deep breathing drone on D with its fifth, a faint choir-like chord, drifting wind, thin high air and, every 8–15 seconds, a low singing bowl in a long reverb. Card sounds are paper only, with no musical chimes: a riffle flutter while the deck shuffles, cards sliding across cloth for the fan, and for each flip an edge flick, the air of the turn and a soft landing (reversed cards add a faint low hum). Choosing the cards, finishing and errors are marked by low singing bowls. One `Sound on / Sound off` switch in the top-right corner controls everything and remembers the choice in `localStorage`; browsers start audio on the visitor's first click or key press
- **solo violin through the draw**: as soon as the user draws, a recording of Bach's Allemanda from Partita No. 2 in D minor (BWV 1004) fades in over the ambient bed, which dips to make room. It starts with the shuffle and carries into the reading, then stops on *Draw again*, on an error, or when sound is switched off. The recording is in the same key as the drone (D)

### Preview

Run this from the repository root, then open http://localhost:8000/tarot-loading/ (`?stay` keeps it shuffling, `?card=18` reveals a single card, `?error` shows the error state):

```bash
python3 -m http.server
```

### Usage

```html
<link rel="stylesheet" href="tarot-loading/tarot-loading.css">
<script src="tarot-loading/tarot-loading.js"></script>
<script>
  TarotLoader.show({ text: "Reading your year" });   // shuffle while loading
  const reading = await fetch("/api/tarot.php", { method: "POST", body: ... }).then((r) => r.json());
  await TarotLoader.reveal(reading);                  // deals these cards; resolves once the user has turned them all over
  // ...show the reading, then:
  TarotLoader.hide();                                 // fade out and remove
</script>
```

`reveal()` takes the whole response from `api/tarot.php`, so the page can pass it straight through:

- `{ "user": ..., "cards": [...], "summary": ... }` — flips the three cards; `slot`, `card_id` and `is_upright` decide position, face and orientation (`roast` and `summary` are for the reading page)
- `{ "error": "..." }` — stops shuffling, dims the deck and shows the message

Options for `reveal(data, options)`:

- `tapToFlip` (default `true`) — wait for the user to turn each card over; `false` flips them automatically one after another
- `onFlip(card, index)` — called after each card turns face up, e.g. to show that card's `roast`
- `continueLabel` — show a button with this text after the last card; `reveal()` resolves when it is pressed

It also accepts just the `cards` array or a single card (`18`, `"The Moon"`). If the request itself fails, call `TarotLoader.fail("message")`.

- Plain HTML/CSS/JavaScript with no dependencies or build step.
- Card faces are read from `assets/cards/NN.webp`, the card back from `assets/tarot/back.png`.
- Respects the system "reduce motion" setting: the shuffle, fan and moving effects are skipped and only the reveal is shown.

## Assets

- `assets/tarot/major/` — the 22 Major Arcana of the Rider-Waite-Smith tarot (illustrated by Pamela Colman Smith, 1909), 720px wide, public domain. Source: [mixvlad/TarotCards](https://github.com/mixvlad/TarotCards)
- `assets/tarot/back.png` — card back, an original design made for this project
- `assets/audio/bach-allemanda-bwv1004.mp3` — J. S. Bach, Partita No. 2 in D minor, BWV 1004, I. Allemanda; solo violin recorded in the MAT Listening Room, Queen Mary University of London, 18 April 2013. Released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Source: [archive.org/details/BachAllemanda_18042013](https://archive.org/details/BachAllemanda_18042013)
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

### Landing page

`index.html` at the repository root is the user-facing GitHub Tarot page, so
`api/`, `assets/` and `tarot-loading/` sit next to it. It calls `api/tarot.php`,
builds the reading behind the animation, lets the user turn the three cards over,
and shows the reading when they press **Read your cards**. Run
`php -S 127.0.0.1:8080 -t .` and open http://127.0.0.1:8080/.

The earlier 3-second shuffle recording page is kept as `shuffle-demo.html`
(used by `capture.mjs`).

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
