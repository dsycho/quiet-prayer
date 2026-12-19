#!/usr/bin/env node
/**
 * Keeps every Bible verse in the app word for word with the public-domain
 * Berean Standard Bible (BSB).
 *
 *   node scripts/bsb.mjs fill    Fill empty verse texts in daily.json and moments.json from the BSB.
 *   node scripts/bsb.mjs check   Check every verse and breath phrase in daily.json, moments.json
 *                                and sessions.json against the BSB. Exits 1 on any mismatch.
 *
 * The BSB text (bsb.txt, ~4 MB) is downloaded once from bereanbible.com into .cache/.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BSB_URL = 'https://bereanbible.com/bsb.txt';
const cachePath = join(root, '.cache', 'bsb.txt');
const dailyPath = join(root, 'src', 'data', 'daily.json');
const sessionsPath = join(root, 'src', 'data', 'sessions.json');
const momentsPath = join(root, 'src', 'data', 'moments.json');

async function loadBsb() {
  if (!existsSync(cachePath)) {
    console.log(`Downloading the BSB text from ${BSB_URL} ...`);
    const res = await fetch(BSB_URL);
    if (!res.ok) throw new Error(`BSB download failed: HTTP ${res.status}`);
    mkdirSync(dirname(cachePath), { recursive: true });
    writeFileSync(cachePath, await res.text());
  }
  const verses = new Map();
  for (const line of readFileSync(cachePath, 'utf8').split(/\r?\n/)) {
    const tab = line.indexOf('\t');
    if (tab < 0) continue;
    const ref = line.slice(0, tab).trim();
    if (/^.+ \d+:\d+$/.test(ref)) verses.set(ref, line.slice(tab + 1).trim());
  }
  if (verses.size < 31000) {
    throw new Error(`The BSB text looks incomplete (${verses.size} verses). Delete ${cachePath} and retry.`);
  }
  return verses;
}

/** "Psalm 23:1–6" → the BSB text of those verses joined by spaces. */
function bsbText(verses, reference) {
  const m = reference.match(/^(.+?) (\d+):(\d+)(?:[–-](\d+))?$/);
  if (!m) throw new Error(`Can't read the reference "${reference}"`);
  const [, book, chapter, first, last] = m;
  const parts = [];
  for (let v = Number(first); v <= Number(last ?? first); v++) {
    const text = verses.get(`${book} ${chapter}:${v}`);
    if (!text) throw new Error(`Not in the BSB: ${book} ${chapter}:${v}`);
    parts.push(text);
  }
  return parts.join(' ');
}

const count = (s, ch) => s.split(ch).length - 1;

/** Drop quote marks that open or close outside the verse, or wrap all of it (the app adds its own). */
function tidyQuotes(text) {
  let t = text;
  if (t.startsWith('“') && count(t, '“') > count(t, '”')) t = t.slice(1);
  if (t.endsWith('”') && count(t, '”') > count(t, '“')) t = t.slice(0, -1);
  if (t.startsWith('“') && t.endsWith('”') && count(t, '“') === 1 && count(t, '”') === 1) {
    t = t.slice(1, -1);
  }
  return t;
}

/** For comparing wording: ignore quote marks, apostrophes, and spacing. */
const normalizeText = (s) =>
  s.normalize('NFC').replace(/[“”"‘’'`]/g, '').replace(/\s+/g, ' ').trim();

/** For breath phrases: also ignore case and punctuation. */
const normalizeWords = (s) =>
  normalizeText(s)
    .toLowerCase()
    .replace(/[.,;:!?()—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function dailyEntries(daily) {
  const list = [];
  for (const [season, entries] of Object.entries(daily.seasons)) {
    entries.forEach((e, i) => list.push({ where: `daily ${season} #${i + 1}`, entry: e }));
  }
  for (const [id, e] of Object.entries(daily.specialDays)) {
    list.push({ where: `daily ${id}`, entry: e });
  }
  return list;
}

function momentEntries(moments) {
  const list = [];
  for (const group of moments.groups) {
    for (const theme of group.themes) {
      theme.verses.forEach((e) => list.push({ where: `moments ${theme.id}`, entry: e }));
    }
  }
  return list;
}

function sessionEntries(catalog) {
  const all = [...catalog.tracks.flatMap((t) => t.sessions), ...catalog.rightNow];
  return all.map((s) => ({
    where: `sessions ${s.id}`,
    entry: { reference: s.scripture.reference, text: s.scripture.text, breathPhrase: s.breathPhrase },
  }));
}

function fillFile(verses, path, entriesOf) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  let filled = 0;
  for (const { entry } of entriesOf(data)) {
    if (!entry.text) {
      entry.text = tidyQuotes(bsbText(verses, entry.reference));
      filled += 1;
    }
  }
  if (filled > 0) writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
  console.log(`Filled ${filled} verse text(s) in ${path.slice(root.length + 1)}.`);
}

async function fill() {
  const verses = await loadBsb();
  fillFile(verses, dailyPath, dailyEntries);
  fillFile(verses, momentsPath, momentEntries);
}

async function check() {
  const verses = await loadBsb();
  const daily = JSON.parse(readFileSync(dailyPath, 'utf8'));
  const moments = JSON.parse(readFileSync(momentsPath, 'utf8'));
  const catalog = JSON.parse(readFileSync(sessionsPath, 'utf8'));
  const items = [...dailyEntries(daily), ...momentEntries(moments), ...sessionEntries(catalog)];

  const problems = [];
  let exact = 0;
  const excerpts = [];

  for (const { where, entry } of items) {
    let source;
    try {
      source = bsbText(verses, entry.reference);
    } catch (err) {
      problems.push(`${where}: ${err.message}`);
      continue;
    }
    if (!entry.text) {
      problems.push(`${where} (${entry.reference}): no verse text. Run "npm run verses:fill".`);
      continue;
    }
    const app = normalizeText(entry.text);
    const bsb = normalizeText(source);
    if (app === bsb) {
      exact += 1;
    } else if (bsb.includes(app)) {
      excerpts.push(`${where} (${entry.reference})`);
    } else {
      problems.push(
        `${where} (${entry.reference}) does not match the BSB.\n    app: ${entry.text}\n    BSB: ${source}`
      );
    }

    if (entry.breathPhrase) {
      const words = normalizeWords(source);
      for (const half of ['inhale', 'exhale']) {
        const phrase = entry.breathPhrase[half];
        if (!phrase || !words.includes(normalizeWords(phrase))) {
          problems.push(`${where} (${entry.reference}): ${half} phrase "${phrase}" is not words from the verse.`);
        }
      }
    }
  }

  console.log(`Checked ${items.length} verses against the BSB: ${exact} exact, ${excerpts.length} exact excerpts.`);
  if (excerpts.length > 0) console.log(`Excerpts: ${excerpts.join('; ')}`);
  if (problems.length > 0) {
    console.error(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }
  console.log('All verse wording matches the BSB.');
}

const command = process.argv[2];
if (command === 'fill') await fill();
else if (command === 'check') await check();
else {
  console.error('Usage: node scripts/bsb.mjs fill|check');
  process.exit(1);
}
