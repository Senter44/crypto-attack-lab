# Part B brief for Codex: the page

You are Codex, building Part B of the attack lab. Part A is the attack library (in `src/lib/`), already
reviewed and passing. Part B is **one web page** that runs those three attacks live in the browser.
Afterwards Claude will read every file, run the tests, open the page in a real browser at several widths,
and recompute the numbers.

Before you start, read:
- this brief, all of it;
- `docs/part-a-review.md` and `docs/part-a-codex-report.md`: what the library does and who wrote which part;
- `docs/facts.md`: the only source of outside facts (dates, names, numbers). Part B states a few; take every
  one from here;
- `docs/part-a-brief.md`: every rule there still holds;
- your own Part A code in `src/lib/`.

Work only inside this folder (`site/`). No network, no installs, no git. Do not edit anything in `src/lib/`
or `test/` that Part A created, and do not edit `docs/facts.md`, `docs/part-a-brief.md`,
`docs/part-a-review.md`, `docs/part-a-codex-report.md` or this brief. You may read `../presentation.html`
(the owner's older local lesson) but change nothing outside `site/`.

## The page in one line

Three mistakes, each in its own panel: see the broken code, press a button to break it on fresh toy data and
watch the secret fall out, then see the same attack fail against the fixed code.

## Files to create

```
index.html                     CSP meta tag, title, links to the CSS and src/main.ts
src/main.ts                    builds the nav, the hero, the three panels and the footer
src/lib/dom.ts                 el, box, button, anchor, svg helpers (createElement/textContent only)
src/lib/format.ts              shortHex, decise, humanTime, projectCrackSeconds
src/content/course.ts          the three course-chapter links (text + href), from docs/facts.md
src/content/copy.ts            the hand-written sentences that state a fact (verbatim-tested)
src/panels/nonce.ts            panel 1
src/panels/rsa.ts              panel 2
src/panels/passwords.ts        panel 3
src/page.css                   design tokens and layout
test/*.test.ts                 at least one test file per new source file
docs/part-b-codex-report.md    your report
```

`index.html` must carry the same Content-Security-Policy meta tag style as the owner's 07 site:
`default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none';
base-uri 'self'`. Title: "Break it yourself: three crypto mistakes and their fixes".

## Rules for the page code

All Part A rules hold: files under 400 lines, functions under 50, lines at most 110 characters, no `any`, no
`console` in `src/`, immutable data, coverage at least 80% per file, `node:crypto` only in tests. In addition:
- **No `innerHTML`, `insertAdjacentHTML`, `document.write` or HTML strings.** Build every node with
  `document.createElement` and `textContent` (use the `dom.ts` helpers). Code excerpts shown on the page go in
  a `<pre><code>` set with `textContent`.
- The page imports the attacks from `../lib/...`; it never reimplements the math.
- Every demo shows a meaningful result **before** anyone presses a button (run the default case on load).
- Every button is a real `<button type="button">`, reachable and operable by keyboard; it shows a visible
  focus ring. Every slider (if any) has a `<label>`. Live results go in an `aria-live="polite"` region.
- Respect `prefers-reduced-motion`: no animated transitions when it is set.
- Semantic colour: green = the secret was recovered (broken), blue = the fix held. Never colour alone; always
  a word too.
- Relative links inside the repo; the three course links are external and get `rel="noopener noreferrer"`.
- JavaScript under 100 kB gzip.

## `format.ts` (pure, fully tested)

- `shortHex(value: bigint): string` — lowercase `0x`, then if the hex is longer than 20 digits show the first
  12 and last 8 with `…` between, else the whole thing. Tests:
  `shortHex(0x1fn)` → `"0x1f"`;
  `shortHex(0x934b1ea10a4b3c1757e2b0c017d0b6143ce3c9a7e6a4a49860d7a6ab210ee3d8n)` →
  `"0x934b1ea10a4b…210ee3d8"`.
- `decise(value: number, places: number): string` — `value.toFixed(places)`. Test `decise(0.3334, 3)` → `"0.333"`.
- `projectCrackSeconds(msPerGuess: number, guessCount: number): number` — `msPerGuess * guessCount / 1000`.
  Throw `RangeError` for a negative or non-finite input. Test `projectCrackSeconds(300, 1920)` → `576`.
- `humanTime(seconds: number): string` — under 1 → "under a second"; under 60 → "N seconds" (rounded);
  under 3600 → "about N minutes" (rounded, at least 1); under 86400 → "about N hours"; else "about N days".
  Tests: `humanTime(0.4)` → `"under a second"`; `humanTime(45)` → `"45 seconds"`;
  `humanTime(576)` → `"about 10 minutes"`; `humanTime(7200)` → `"about 2 hours"`.

## `content/course.ts` and `content/copy.ts`

`course.ts` exports the three links, href taken from `docs/facts.md`:
- nonce → Encryption 11, text "The course chapter: repeating a nonce";
- rsa → Encryption 09, text "The course chapter: RSA and key size";
- passwords → Encryption 08, text "The course chapter: salting and slow hashing".

`copy.ts` exports these exact sentences (each traceable to a fact ID; a test checks the numbers and names
below appear in `docs/facts.md`, and that none of the "Do not say" items appear in `copy.ts`):
- nonceStory: "In December 2010, people recovered the PlayStation 3 signing key because it signed with the
  same secret number every time." (F1)
- nonceStory2: "In August 2013, a weak random number generator on Android let thieves take Bitcoin from
  wallets the same way." (F3, F4)
- nonceFix: "RFC 6979 builds the secret number from the private key and the message, so two signatures never
  share one." (F5)
- rsaSize: "A 2048-bit RSA key has about 112 bits of security; a 1024-bit key has 80 bits or less." (F6)
- rsaReal: "The largest RSA number factored in public, RSA-250, is 829 bits, and a team finished it in 2020."
  (F7)
- passwordFix: "OWASP says to give every password its own salt and to use a slow function; for PBKDF2 it
  recommends 600,000 rounds." (F8, F9, F10)

A test asserts each of these strings appears in `docs/facts.md`: "December 2010", "PlayStation 3",
"August 2013", "Android", "RFC 6979", "2048-bit"→check "2048", "112", "829", "RSA-250", "600,000".
(Where the sentence rewords the fact, the test checks the numbers and proper names, not the whole sentence.)

## Panel 1 — `#nonce`: "The signature that gives up its key"

Heading "Sign twice with the same number, lose everything".

1. **The broken code:** show, as text, the one-line mistake — a signer that reuses a fixed nonce `k` for every
   message (a short excerpt, five or six lines, in a `<pre>`).
2. **The setup:** a toy wallet with a fixed private key. Build it once on load from `seededRandom('wallet')`:
   private key `d = randomBelow(N - 1n, random) + 1n`. Two messages, "Pay Alice 10 coins" and
   "Pay Bob 5 coins", hashed with the page's SHA-256. Sign both with `signWithNonce` using one fixed nonce
   `k = randomBelow(N - 1n, seededRandom('nonce')) + 1n`. Show z₁, z₂, r (point out r₁ = r₂ — the only visible
   tell), s₁, s₂, each with `shortHex`.
3. **Break it:** a button "Break it" runs `recoverKeyFromNonceReuse`. In the live region show the recovered
   nonce k and private key d (shortHex), and the line "Recovered key matches the wallet: ✓ yes" in green,
   comparing with the wallet's real d.
4. **New case:** a button "New wallet" repeats the whole thing with `browserRandom` (fresh d and k), so the
   reader sees it is not a trick. The page still shows r₁ = r₂ and recovers the key.
5. **The fix:** sign the same two messages with `signDeterministic`, show that r₁ ≠ r₂ now, and that
   `recoverKeyFromNonceReuse` returns "different-r" — print "The fix holds: nothing recovered" in blue.
6. Under it: `nonceStory`, `nonceStory2`, `nonceFix`, and the course link.

Tests (jsdom): after the panel renders, the recovered d equals the seeded wallet's d; r₁ equals r₂ for the
broken signer; the deterministic signatures have different r and the attack returns `different-r`. Put any
logic that the test needs (building the demo, recovering) in a small exported function so the test does not
scrape text.

## Panel 2 — `#rsa`: "A key too small to keep a secret"

Heading "A 64-bit RSA key falls in a blink".

1. **The broken code:** show the toy key being made at 64 bits (`generateTinyKey(64, ...)`), as text.
2. **The setup:** on load, build a key from `seededRandom('rsa')` at `PAGE_RSA_BITS` (64). The secret is the
   text "4821" turned into a number with `textToNumber`, then `encrypt`. Show n, e, and the ciphertext.
3. **Break it:** a button runs `breakTinyRsa(publicKey, ciphertext, browserRandom, 20000)`. Show p, q, φ, d
   and the recovered secret text, and how many iterations the factoring took. The recovered text "4821" is
   shown in green.
4. **New key:** a button "New key" makes a fresh 64-bit key with `browserRandom` and a secret drawn from a
   small fixed list of toy secrets in `copy.ts` (for example "4821", "7310", "home"), and breaks it again.
5. **The fix:** do not run anything heavy. Show the sentence `rsaSize` and `rsaReal`, and a line that a
   2048-bit modulus has about 617 decimal digits versus this key's about 20, so the same method would not
   finish "before the sun burns out". (That phrase is fine; it is not a fact claim with a number.)
6. Under it: the course link.

Tests: the demo key has exactly 64 bits, `p * q === n`, both primes; the recovered text equals the secret for
the seeded case; with a tiny budget (`maxIterations` 10) on a fresh 64-bit key `breakTinyRsa` returns
`ok: false` with reason `budget`. Keep heavy work out of the test: use the seeded 64-bit key only.

## Panel 3 — `#passwords`: "Fast hashes and no salt"

Heading "Unsalted hashes crack together; salt and slowness stop that".

1. **The broken store:** show the four `USERS` with their unsalted SHA-256 hashes (shortHex). Point out that
   two users have the **same** hash, so they chose the same password.
2. **Break it (no salt):** a button runs `crackUnsalted(hash, CANDIDATES)` for each user. Show each user's
   recovered password and the number of guesses, and a note that the two matching users fell in one go
   because the hash is the same. Recovered passwords in green.
3. **The fix — salt:** build a salted record for each user with `makeSaltedRecord(password,
   PAGE_PBKDF2_ITERATIONS, browserRandom)` and show that the two shared-password users now have **different**
   stored hashes, so an attacker must attack each separately.
4. **The fix — slowness:** measure one `deriveSalted` at `PAGE_PBKDF2_ITERATIONS` (600,000) with
   `performance.now()` (do this once, off the main work). Show the measured milliseconds, then use
   `projectCrackSeconds` and `humanTime` to show how long the whole dictionary (480 words) against all four
   users (1,920 derivations) would take, printed as "about N …". Make clear this is an estimate from one
   measured guess. Do **not** run the full salted crack on the page.
5. Under it: `passwordFix` and the course link.

Tests: `crackUnsalted` finds every user's password at the right guess count (reuse Part A data); the two
shared-password users have equal unsalted hashes and different salted hashes; `projectCrackSeconds(ms, 1920)`
and `humanTime` give the expected shape. Do not run 600,000-round PBKDF2 in a test; test the projection with a
fixed ms.

## `main.ts`, nav and footer

Build a top `<nav aria-label="Panels">` with links to `#nonce`, `#rsa`, `#passwords`. A short hero at `#top`:
the title, one sentence ("Three small mistakes. Each one hands over the secret. Each one has a known fix."),
and the safety line "Every key and password here is made up by the page. Nothing touches real keys, real
wallets or real password lists." A footer: "Built with OpenAI Codex. The two attack steps and this review by
Claude." and a "Back to top" link.

## README and style test

- Update `README.md` (create it if absent) to describe the lab, link `docs/part-a-brief.md`,
  `docs/part-a-review.md` and `docs/part-b-brief.md`, and state the Codex/Claude split as the report does.
- If a `test/style.test.ts` exists, add this brief to its checked files; otherwise skip.

## Look and feel

A clean, plain, modern look with a light background. Use CSS custom properties for colour, spacing and type.
Readable monospace for code and hex. The three panels are cards with clear headings and generous spacing, not
a uniform grid. Responsive down to 320 px with no sideways scroll; the nav may wrap on narrow screens. Follow
the owner's web rules: animate only `transform`/`opacity`, semantic HTML (`header`, `nav`, `main`, `section`,
`footer`), one accent colour used with meaning.

## When you finish

Run `npm run typecheck`, `npm test`, `npm run coverage` and `npm run build`. Give your report as your final
reply (do not only write it to a file). Include:
- the files added or changed;
- the test count, results and coverage per file;
- the JS and CSS sizes, raw and gzip;
- the exact values your code produced for the testable cases (shortHex, projectCrackSeconds, humanTime, the
  seeded wallet's recovered key check, the seeded RSA recovery, the crackUnsalted guess counts);
- every string in `src/content/copy.ts`;
- anything you were unsure about.

You cannot see the page, so say so. Do not claim something passed unless you ran it.
