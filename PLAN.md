# PLAN.md — Foundations of Quiet Prayer

This file captures the product, theological, clinical-safety, design, and technical constraints for **Foundations of Quiet Prayer** so all future sessions follow the same specification.

## Product Concept
A minimal, calm, progressive Christian prayer web app prototype and companion editorial website, structured like Headspace's sequential "Basics" course—**NOT** a devotional feed, social network, or sprawling content library.

## Evidence-Based & Devotional Principles
1. **Scripture-Anchored & Christocentric (Public-Domain BSB Only)**
   - Every session centers on verbatim public-domain **Berean Standard Bible (BSB)** Scripture so users meditate on God's Word rather than sitting in blank mind-emptying silence.
   - Single-verse anchor across Foundations, Breath Prayer, Ignatian Examen, Practicing Silence, Right Now, and Seasons—with one explicit **full-passage exception** for **Track 3: Lectio Divina (Psalm 23:1–6)**.
   - Never invent Bible quotes or copy copyrighted translations.

## Five Progressive Tracks (Suggested Order, Never Locked)
1. **Track 1 — Foundations** (10 days, 5 min default): Core quiet prayer rhythm.
2. **Track 2 — Breath Prayer** (7 days, 5 min default): Two-part Scripture phrases synced to inhale/exhale on the breathing ring (Day 7 lets users pick their own phrase from the week).
3. **Track 3 — Lectio Divina** (7 days, 5 min default): Slow reading, reflection, response, and rest with full Psalm 23 all week (Day 4 dark valley explicitly suggests Eyes-open mode & Ground).
4. **Track 4 — Ignatian Examen** (7 days, 5 min default, suggested after 6 p.m.): Mercy-first evening review with "hand one moment over, once" and "offer once and rest" guardrails.
5. **Track 5 — Practicing Silence** (7 days, 10 min default): One gentle prayer word (Jesus, Abba, Peace) with a soft midpoint chime and Day 1 trauma-informed unloading note.
2. **Spoken Voice Guide + Soft Instrumental Hymn**
   - Uses the browser Web Speech API (`src/lib/voiceGuide.ts`) to speak each `"voice"` cue calmly (with drop-in support for recorded `audioSrc` MP3s later), toggleable On/Off.
   - Uses a zero-dependency Web Audio API instrumental arrangement of *"Be Thou My Vision"* (Slane, traditional Irish melody, public domain) in `src/lib/audioEngine.ts` with smooth ducking while the voice speaks and a warm D-major closing chime.
3. **Closing Prayer Response**
   - Every session concludes with a tailored closing prayer prompt inviting the user to respond to God in their own words—*"offer prayer once & rest"*—saved privately in `localStorage`.
4. **Selectable Rhythmic Breathing Patterns (`6/min`, `Box`, `4-7-8`)**
   - Defaults to gentle, hold-free **6 breaths/min** (`4.5s` inhale / `5.5s` exhale, ~0.1 Hz; Bernardi et al., 2001).
   - Also lets users switch in the Player to **Box (`4-4-4-4`)** or **`4-7-8` Calm**, driving the breathing ring and live phase countdown (`Inhale`, `Hold`, `Exhale`, `Rest`) directly, with a trauma-safe reminder to skip holds anytime they feel tight.
5. **Trauma-Informed & Scrupulosity Guardrails**
   - **Open-Eyes Mode** in the Player with a soft warm focal anchor.
   - Discreet **"Need to ground?"** drawer with a 5-step Open-Eyes Grounding exercise + 988/clinical care note.
   - **"Offer once & rest"** framing, explicit reminders that passing thoughts are not choices, and zero AI absolution/reassurance bots.
6. **Grace-Based Progress (No Scorecards)**
   - Uses a single quiet cumulative line (`"X days in stillness"`) and gentle checkmarks—never fragile streak counters, empty-day dot grids, or missed-day badges.

## Today's Verse (Daily, Free-Form, Follows the Church Year)
Tracks are for people who want structure; **Today's verse** is for people who want a verse to pray every day with more freedom. It has no start or end, so it is not a track.
- **One BSB verse a day, chosen by the church calendar** (`src/lib/churchYear.ts`, computed from the date; Easter by the anonymous Gregorian algorithm): Advent, Christmas, Epiphany, Lent, Holy Week, Easter, Ordinary Time. Special days (Christmas Day, Epiphany, Ash Wednesday, Easter Sunday, Ascension, Pentecost, Christ the King) and each day of Holy Week have their own verse and spoken opening. Good Friday and Holy Saturday openings suggest Eyes-open mode and Ground.
- **Data:** `src/data/daily.json` — a verse list per season (repeats if the season is longer than its list) plus special days. Each entry: reference, verbatim BSB text, and a two-part breath phrase taken from the verse's own words. Lent is framed as coming home, never self-examination (no Psalm 51, no "search me").
- **The person chooses how to pray** (remembered): Read & rest, Breathe it, Stay with a word, Just silence. Same Player and 3/5/10 min; route `#app/daily`.
- **"Keep praying this one"** holds a verse across days until "Back to today's verse".
- **Today screen:** Today's verse is always the main card, above the Tracks list. "Prayed today" is shown; nothing is ever marked missed.
- **Scripture check:** `npm run verses:fill` fills empty verse texts from the BSB; `npm run verses:check` (also run in CI before every deploy) fails if any verse in `daily.json` or `sessions.json` is not word-for-word BSB, or a breath phrase is not words from its verse. A hand-set text must be an exact excerpt (used to drop psalm headings like "For the choirmaster."). The BSB file is cached in `.cache/` (git-ignored).
- **Preview any day:** add `?date=YYYY-MM-DD` before the hash, e.g. `/?date=2027-02-10#app/today` for Ash Wednesday.

## App Screens (EXACTLY 3) + Companion Editorial Website
- **Editorial Website** (`#` home): Introduces the approach, links directly into Days 1–10, Right Now resets, and Scripture-for-Every-Moment themes.
- **Screen 1 — Today (`#app/today`)**: Built around two things, Today's verse and Tracks. Top: the church day in its season color (`"Friday · Advent, week 3"`), a calm greeting (`"Take five quiet minutes"`), and the season's line. Then the **Today's verse** card (verse, four ways to pray, `Begin`, "Keep praying this one"). Then **Tracks**: one list of all five tracks (title, what it teaches, length, and a quiet status: `Start here`, `Next: <day title>`, or `Walked through`). Tapping a track opens its days with `Begin` / `Continue` / `Begin again`. No "Day X of N" counters anywhere. Below: a `Need a moment right now?` row to Right Now & Seasons, and the `"X days in stillness"` line only once it is above zero.
- **Screen 2 — Right Now & Themes**: Top 3 quick resets (**Anxiety**, **Exhaustion**, **Frustration**) plus **Scripture for Every Moment** playable themes (**Joy**, **Grief**, **Low Seasons**, **Fear**, **Peace**, **Forgiveness**, **Uncertainty**, **Weakness**). Tapping any card opens the Player.
- **Screen 3 — Player**: Session title & badge, 1-verse BSB Scripture anchor card, 6-breaths/min breathing/progress ring (with Open-Eyes toggle), live cue caption, large Play/Pause button, `3 min` / `5 min` / `10 min` duration toggle, Instrumental Hymn volume slider, `Voice: On/Off`, `Eyes open: On/Off`, `Ground?`, quiet `"Finish & offer closing prayer →"` option, and the Closing Prayer Response screen (`Offer prayer & rest` + optional `Peace / Presence / Connection` check-in).

## Explicit Non-Goals (DO NOT BUILD)
- Login, accounts, backend, database, cloud sync, or analytics
- Community feed, radio, TV, video, AI reassurance chat, or full Bible reader
- Confetti, gamification, or punitive streaks
