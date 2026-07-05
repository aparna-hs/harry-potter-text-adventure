# Auror Exam: The Retro Trials

A retro pixel-art platformer (think NES-era Mario) reimagining of the
[Auror Examination text adventure](../README.md). Same Ministry maze, now
side-scrolling — run, jump, and cast your way through five trials to reach
the Mirror of Erised.

**Zero dependencies. No build step.** Plain HTML5 canvas + vanilla JS, so this
folder can be lifted straight into its own repo later.

## Run it

```bash
# Option 1: just open it
open index.html          # macOS
xdg-open index.html      # Linux

# Option 2: serve it (recommended for some browsers)
npx serve retro-game
```

Deploy anywhere static files go (Vercel, GitHub Pages, Netlify) — no config needed.

## Controls

| Key | Action |
|---|---|
| ← → / A D | Move |
| Z / ↑ / W | Jump (hold for higher) |
| X / SPACE | Cast spell |
| ENTER | Start / continue |
| ↑ / ↓ | Choose at the Mirror |

## The Five Trials

1. **The Dark Corridor** — Pitch black until you find the Lumos orb. Devil's
   Snare writhes on the ground, and the exit door needs a key.
2. **The Skrewt Chasm** — Blast-Ended Skrewts patrol the gaps. Their shells
   are armoured and their ends *blast* — don't jump on them, shoot them.
3. **The Cold Chamber** — Dementors drift toward you and chill you slow.
   Spells pass right through them: collect 3 happy memories to ready your
   Patronus, and eat chocolate to recover.
4. **The Inferi Lake** — The dead sleep beneath the black water and lunge
   when you cross. Stunning spells only stagger them; find the fire rune —
   only flame drives back Inferi.
5. **The Duel & The Mirror** — Ministry guards, then a masked Death Eater
   boss behind a magical barrier. Win the duel and face the Mirror of
   Erised: gaze into it, or turn away. Choose the way Dumbledore would.

## Grounded in the books

- **Devil's Snare** likes the dark and damp (*Philosopher's Stone*)
- **Blast-Ended Skrewts** with armoured shells and exploding ends, straight
  from the Triwizard maze (*Goblet of Fire*)
- **Chocolate heals** what Dementors take — Lupin's remedy (*Prisoner of Azkaban*)
- **Memories power the Patronus** — it feeds on a single happy thought (*PoA*)
- **Inferi fear fire** — the cave lake (*Half-Blood Prince*)
- **Bertie Bott's beans** as score pickups
- **O.W.L. grades** at the end: Outstanding, Exceeds Expectations, Acceptable, Poor
- **The Mirror of Erised**: "It does not do to dwell on dreams and forget to
  live." Turning away earns a wisdom bonus; gazing costs you (*PS*)

## Structure

```
retro-game/
├── index.html   # page shell + canvas
├── game.js      # entire engine: sprites, levels, physics, enemies, UI
└── README.md
```

The original terminal text adventure lives in `../src/` and is untouched —
this folder is fully standalone.
