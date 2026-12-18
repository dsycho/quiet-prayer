# PLAN.md — Foundations of Quiet Prayer

This file captures the product, theological, clinical-safety, design, and technical constraints for **Foundations of Quiet Prayer** so all future sessions follow the same specification.

## Product Concept
A minimal, calm, progressive Christian prayer web app prototype and companion editorial website, structured like Headspace's sequential "Basics" course—**NOT** a devotional feed, social network, or sprawling content library.

## Evidence-Based Principles (Research Blueprint)
1. **Scripture-Anchored & Christocentric (V1 Primary Voice)**
   - Explicitly Christian and relational—never syncretistic "empty your mind" copy.
   - Any future Scripture added to sessions MUST use the public-domain **Berean Standard Bible (BSB)** only.
2. **Active ~6 Breaths/Min (~0.1 Hz) Rhythmic Cadence**
   - Visual breathing pacer uses a gentle 10-second cycle (~4.5s inhale / ~5.5s exhale) supporting active paced prayer (Bernardi et al., 2001).
3. **Trauma-Informed Safeguards**
   - **Open-Eyes Mode** in the Player with a soft, warm visual anchor so users never feel forced into closed-eyes inward focus.
   - Discreet **"Need to ground?"** drawer offering an immediate Open-Eyes 5-Sounds Grounding exercise plus clear, non-alarmist care resources (988 Lifeline, licensed clinicians).
   - Honest expectation-setting that buried stress or feelings may surface ("unloading") during quiet time.
4. **Scrupulosity (Religious OCD) Guardrails**
   - **"Offer it once & rest"** framing—never "pray again until you mean it" or compulsive sin audits.
   - Explicit gentle reminders that a passing/intrusive thought is not a deliberate choice.
   - **Never** build an AI reassurance or absolution chatbot.
5. **Grace-Based Habit Science**
   - **Rolling 28-Day Sabbath-Aware Rhythm** (calibrated around 5 of 7 days, explicitly honoring rest days) paired with `"Days paused"`.
   - Zero punitive streak counters, missed-day red badges, or guilt notifications.
6. **Honest Boundaries**
   - Clearly communicate that a prayer app supports daily spiritual rhythm and is not a substitute for ERP, trauma therapy, or psychiatric care.

## Tech Stack & GitHub Pages Deployment
- **Stack**: Vite + React + TypeScript + Tailwind CSS
- **GitHub Pages**: `vite.config.ts` uses `base: './'` and `.github/workflows/deploy.yml` auto-deploys `dist/` to GitHub Pages on push to `main`.
- **Zero External Files or APIs (V1)**: No external font requests, audio URLs, backend APIs, or analytics.
- **Navigation**: Hash-based entry between the calm Editorial Website (`#/` or default home) and the strictly 3-screen Prayer App (`#app`: Today, Right Now, Player) so relative GitHub Pages hosting works without server rewrites.

## App Screens (EXACTLY 3)
1. **Today**
   - Calm greeting: `"Take five quiet minutes"`
   - Grace-based progress (`"Days paused"` + Rolling 28-Day Sabbath-Aware Rhythm dots + gentle checkmarks)
   - Next session card in the 10-day **"Foundations of Quiet Prayer"** curriculum (`Day X of 10`, title, 1-sentence focus)
   - One primary `Start` button
   - Subtle links to browse **Days 1–10**, jump to **Right Now**, and return to the website overview
2. **Right Now**
   - Exactly **3** short (3-minute) reset cards: **Anxiety**, **Exhaustion**, **Frustration**
   - Tapping any card opens the **Player**
3. **Player**
   - Session title and day/category badge
   - Understated ~6 breaths/min breathing/progress ring + optional **Open-Eyes Mode** soft visual anchor
   - Current cue caption text
   - Large Play/Pause button (single primary action)
   - Duration toggle: `3 min` / `5 min` / `10 min`
   - Ambient volume slider (soft filtered noise/rain bed)
   - Discreet **"Need to ground?"** 5-Sounds Open-Eyes Grounding drawer
   - Completion state: calm 3-tap check-in (`Peace` / `Presence` / `Connection`) + optional 1-line reflection note saved in `localStorage`

## Future Thematic Journeys Roadmap (Modular Data Schema)
`src/data/sessions.json` is structured so future thematic paths can drop into the exact same modular cue-timeline engine (`voice`, `silence`, `bell`) without cluttering Today:
- **Joy & Everyday Gratitude** — lingering in ordinary mercies and quiet gladness
- **Grief & Honest Lament** — praying honestly through loss without spiritual bypassing
- **Low Seasons & Depression** — gentle, low-capacity companionship paired with clear care resources
- **Forgiveness & Mercy** — patient, multi-session forgiveness practice (REACH-inspired)

## Design Direction
- **Palette**: Warm off-white paper (`#F7F4EE`), card (`#FBF9F5`), surface (`#EFECE4`), deep charcoal text (`#232220`), muted stone (`#57534E`), muted sage/olive accent (`#4F6351`).
- **Typography**: Local readable serif for titles/prompts + clean sans-serif for controls (zero external font requests).
- **Accessibility**: Generous whitespace, WCAG AA+ contrast, minimum `48px` tap targets, strictly one primary action per screen, zero religious clipart.

## Explicit Non-Goals (DO NOT BUILD)
- Login, accounts, backend, database, cloud sync, or analytics
- Community feed, radio, TV, video, AI reassurance chat, or full Bible reader
- Confetti, gamification, or punitive streaks
