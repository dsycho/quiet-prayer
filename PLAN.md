# PLAN.md — Foundations of Quiet Prayer

This file captures the product, theological, clinical-safety, design, and technical constraints for **Foundations of Quiet Prayer** so all future sessions follow the same specification.

## Product Concept
A minimal, calm, progressive Christian prayer web app prototype and companion editorial website, structured like Headspace's sequential "Basics" course—**NOT** a devotional feed, social network, or sprawling content library.

## Evidence-Based & Devotional Principles
1. **Scripture-Anchored & Christocentric (Public-Domain BSB Only)**
   - Every session centers on verbatim public-domain **Berean Standard Bible (BSB)** Scripture so users meditate on God's Word rather than sitting in blank mind-emptying silence.
   - Single-verse anchor across Foundations, Breath Prayer, Ignatian Examen, Practicing Silence, Right Now, Today's verse, and Scripture for every moment (short passages of up to four verses where the thought needs them)—with one explicit **full-passage exception** for **Track 3: Lectio Divina (Psalm 23:1–6)**.
   - Never invent Bible quotes or copy copyrighted translations.

## Five Progressive Tracks (Foundations First, Then Any Path)
- **Track 1 — Foundations** is always open. Once it is finished, Tracks 2–5 all open and can be walked in any order.
- Days inside a track open one at a time: every day up to one past the furthest day prayed. A track with any day prayed stays open.
- Locks are a guide, not a gate (`src/lib/progression.ts`): tapping a locked day shows when it opens ("Opens after Day 4") and a quiet **Pray it now**, for anyone whose saved progress was lost (a new phone, a cleared browser, or Safari clearing site data). Links to any day always open.
- Gentle wording only ("Opens after Foundations"), never pass/fail ("Complete … first"); one note per locked track, not a label on every day.
- **Today's verse**, **Right Now** 3-minute resets, and all **19 Scripture-for-every-moment themes (135 BSB verses)** stay always open for immediate pastoral care.
1. **Track 1 — Foundations** (10 days, 5 min default): Core quiet prayer rhythm.
2. **Track 2 — Breath Prayer** (7 days, 5 min default): Two-part Scripture phrases synced to inhale/exhale on the breathing ring (Day 7 lets users pick their own phrase from the week).
3. **Track 3 — Lectio Divina** (7 days, 5 min default): Slow reading, reflection, response, and rest with full Psalm 23 all week (Day 4 dark valley explicitly suggests Eyes-open mode & Ground).
4. **Track 4 — Ignatian Examen** (7 days, 5 min default, evening): Mercy-first evening review with "hand one moment over, once" and "offer once and rest" guardrails.
5. **Track 5 — Practicing Silence** (7 days, 10 min default): One gentle prayer word (Jesus, Abba, Peace) with a soft midpoint chime and Day 1 trauma-informed unloading note.
2. **Spoken Voice Guide + Soft Instrumental Hymn**
   - Uses the browser Web Speech API (`src/lib/voiceGuide.ts`) to speak each `"voice"` cue calmly (with drop-in support for recorded `audioSrc` MP3s later), toggleable On/Off.
   - Uses a zero-dependency Web Audio API instrumental arrangement of *"Be Thou My Vision"* (Slane, traditional Irish melody, public domain) in `src/lib/audioEngine.ts` with smooth ducking while the voice speaks and a warm D-major closing chime.
3. **Closing Prayer Response**
   - Every session concludes with a tailored closing prayer prompt inviting the user to respond to God in their own words—*"offer prayer once & rest"*—saved privately in `localStorage`.
4. **Selectable Rhythmic Breathing Patterns (`6/min`, `Box`, `4-7-8`)**
   - Defaults to gentle, hold-free **6 breaths/min** (`4.5s` inhale / `5.5s` exhale, ~0.1 Hz; Bernardi et al., 2001). The 3-minute **Right Now** resets always start with this hold-free pattern, even if Box or 4-7-8 was chosen elsewhere; a pattern picked during a reset applies to that reset.
   - Also lets users switch in the Player to **Box (`4-4-4-4`)** or **`4-7-8` Calm**, driving the breathing ring and live phase countdown (`Inhale`, `Hold`, `Exhale`, `Rest`) directly, with a trauma-safe reminder to skip holds anytime they feel tight.
5. **Trauma-Informed & Scrupulosity Guardrails**
   - **Open-Eyes Mode** in the Player with a soft warm focal anchor.
   - A discreet **Ground** button in the Player header opens a 5-step open-eyes grounding panel ("Take a steadying pause") + clinical care note. Its crisis line and "Back to prayer" stay pinned in view while the steps scroll.
   - **Crisis line** (`src/components/CrisisLine.tsx`), always the same words with tappable `Call 988` / `Text 988` links and a pointer to local emergency numbers outside the US: on Right Now (under the resets), at the top of the Grief, Low seasons and Loneliness theme pages, in the Ground drawer, and in the homepage footer.
   - **Voice pause:** Pause stops speech cleanly and Play restarts the interrupted sentence from its beginning, so no Scripture is skipped.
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
- **Scripture check:** `npm run verses:fill` fills empty verse texts from the BSB; `npm run verses:check` (also run in CI before every deploy) fails if any verse in `daily.json`, `moments.json` or `sessions.json` is not word-for-word BSB, or a breath phrase is not words from its verse. A hand-set text must be an exact excerpt (used to drop psalm headings like "For the choirmaster."). The BSB file is cached in `.cache/` (git-ignored).
- **Preview any day:** add `?date=YYYY-MM-DD` before the hash, e.g. `/?date=2027-02-10#app/today` for Ash Wednesday.

## Scripture for Every Moment (Themes, Several Verses Each)
For when someone knows what they are carrying. Taken from the Christian portion (Old and New Testament) of the "Scriptures for Every Life Moment" handbook, re-quoted word for word from the BSB.
- **19 themes in the handbook's four arcs** (after Brueggemann's orientation, disorientation, and new orientation): Light and belonging: Joy, Gratitude, Wonder, Love; Storm and shadow: Grief, Fear, Loneliness, Low seasons, Anger, Doubt, Guilt; Through the valley: Weariness, Waiting, Peace, Forgiveness; Renewal and purpose: Hope, Decisions, Work, Growing older.
- **135 verses, 6–8 per theme**, in `src/data/moments.json`: reference, verbatim BSB text, a breath phrase from the verse's own words, and an optional one-line context note. Checked by `npm run verses:check` like every other verse.
- **Order inside a theme:** honest lament before hope (e.g. Grief opens with "Jesus wept." and Psalm 88 before Revelation 21:4), so no one is rushed from verse 1 to verse 6.
- **Context notes** restore the setting of often-misread verses instead of dropping them: Jeremiah 29:11 (exiles told to wait seventy years), Philippians 4:11–13 (contentment in hunger and plenty, not winning), 1 Corinthians 10:13 (temptation, not "more than you can handle"), Psalm 46:10 ("let go," spoken over war), Proverbs 3:5–6 (a proverb, not a contract), Romans 12:18 (forgiving never means going back to someone unsafe). Romans 8:28 is left out.
- **Kept out on purpose:** verses whose second half undercuts the moment (e.g. the end of Ecclesiastes 9:10 is trimmed), healing promises that can shame the chronically ill (James 5:14–15; Psalm 41:3, swapped in Weariness for Psalm 46:1), and "not a spirit of fear" (2 Timothy 1:7) for anxious readers.
- **Praying a verse:** same four ways as Today's verse (one shared choice), same Player and 3/5/10 min. Routes: `#app/moment/<theme>` (the theme page) and `#app/moment/<theme>/<verse>` (the session, e.g. `#app/moment/grief/psalm-34-18`). A gentle check marks verses prayed before. The eight earlier single-verse themes (`#app/player/theme-joy` and so on) redirect to the same verse in its new theme.

## App Screens (EXACTLY 3) + Companion Editorial Website
- **Editorial Website** (`#` home, `src/components/WebsiteHome.tsx`): Something to pray before anything about the app. Top: the church day in its season color, "Five quiet minutes with God", and **Today's verse** (four ways to pray as small chips, `Pray this verse · N min`), then the three 3-minute resets under `Need a moment right now?`. **Tracks** (`#tracks`): Foundations as one featured card (`Begin Day 1` / `Continue` / `Begin again`, `See all 10 days`), then `Then choose any path` with Tracks 2–5 as rows that open to their days. **Scripture for every moment** (`#themes`): theme chips, hardest moments first, with `+7 more`. **Approach** (`#approach`): three short promises. Footer: honest boundaries and 988. The header wordmark reads "Quiet Prayer" so it isn't confused with Track 1's name. Anything opened from the homepage (a verse, a reset, a track day, a theme) shows a `Home` back button that returns to the same place on the homepage; the resets say they start with sound ("Each starts the moment you tap, with soft music and a gentle voice").
- **Screen 1 — Today (`#app/today`)**: Built around two things, Today's verse and Tracks. Top: the church day in its season color (`"Friday · Advent, week 3"`), a calm greeting (`"Take five quiet minutes"`), and the season's line. Then the **Today's verse** card (verse, four ways to pray, `Begin`, "Keep praying this one"). Then **Tracks**: one list of all five tracks (title, what it teaches, length, and a quiet status: `Start here`, `Next: <day title>`, or `Walked through`). Tapping a track opens its days with `Begin` / `Continue` / `Begin again`. No "Day X of N" counters anywhere. Directly under the verse card: a `Need a moment right now?` row to Right Now and Scripture for every moment, so help is never two screens down. At the bottom: the `"X days in stillness"` line only once it is above zero. The footer link back to the website reads `Home`.
- **Screen 2 — Right Now & Themes**: Top 3 quick resets (**Anxiety**, **Exhaustion**, **Frustration**) that start at once, then **Scripture for every moment**: 19 themes in four groups. Tapping a theme opens its page (way to pray + a list of verses with any context notes); tapping a verse opens the Player.
- **Screen 3 — Player**: Session title & badge, 1-verse BSB Scripture anchor card, 6-breaths/min breathing/progress ring (with Open-Eyes toggle), live cue caption, large Play/Pause button, `3 min` / `5 min` / `10 min` duration toggle, Instrumental Hymn volume slider, `Voice: On/Off`, `Eyes open: On/Off`, `Ground` (opens the grounding panel), quiet `"Finish & offer closing prayer →"` option, and the Closing Prayer Response screen (`Offer prayer & rest` + optional `Peace / Presence / Connection` check-in).

## Explicit Non-Goals (DO NOT BUILD)
- Login, accounts, backend, database, cloud sync, or analytics
- Community feed, radio, TV, video, AI reassurance chat, or full Bible reader
- Confetti, gamification, or punitive streaks
