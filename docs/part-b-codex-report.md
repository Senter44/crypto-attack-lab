# Part B build report

**All four checks passed.** `npm run typecheck`, `npm test`, `npm run coverage` and `npm run build`
completed successfully. All 77 tests passed across 20 files, including 26 new tests written first.
Every measured file exceeded 80% on all four coverage metrics.

**I cannot see the page.** I tested the DOM and controls in jsdom. Visual layout at 320 px, actual keyboard
navigation, screen-reader announcements and browser timing remain unverified.

## Files and authorship

OpenAI Codex built Part B and most of Part A. Claude reviewed Part A, implemented the password comparisons
and final nonce recovery, corrected the primality bases and updated the affected tests.

- Added `index.html`, `README.md`, `src/main.ts`, `src/page.css`, `src/dom.ts` and `src/format.ts`.
- Added `src/content/{copy,course}.ts` and `src/panels/{nonce,rsa,passwords}.ts`.
- Added `test/{copy,course,dom,format,index,main,nonce,page,passwords,rsa}.test.ts`.
- Added `docs/part-b-codex-report.md`. The commands generated `dist/` and refreshed `coverage/`.
- No protected files changed. I used no network, installs or Git.

## Tests and coverage

Paths are relative to `src/` except for `index.html`. Coverage is in percent.

| File | Tests | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|---:|
| main.ts | 3 | 100 | 100 | 100 | 100 |
| dom.ts | 3 | 100 | 100 | 100 | 100 |
| format.ts | 4 | 100 | 100 | 100 | 100 |
| content/copy.ts | 2 | 100 | 100 | 100 | 100 |
| content/course.ts | 1 | 100 | 100 | 100 | 100 |
| panels/nonce.ts | 2 | 95 | 84.61 | 100 | 100 |
| panels/rsa.ts | 4 | 100 | 94.11 | 100 | 100 |
| panels/passwords.ts | 5 | 97.82 | 85.71 | 100 | 100 |
| index.html | 1 | — | — | — | — |
| page.css | 1 | — | — | — | — |
| lib/config.ts | 1 | 100 | 100 | 100 | 100 |
| lib/random.ts | 4 | 100 | 100 | 100 | 100 |
| lib/attacks/nonce-reuse.ts | 8 | 93.33 | 93.33 | 100 | 95 |
| lib/attacks/tiny-rsa.ts | 15 | 96.24 | 93.97 | 100 | 100 |
| lib/attacks/password-hash.ts | 11 | 98 | 95.83 | 100 | 100 |
| lib/hash/hmac.ts | 1 | 100 | 100 | 100 | 100 |
| lib/hash/sha256.ts | 1 | 100 | 100 | 100 | 100 |
| lib/math/bytes.ts | 3 | 100 | 100 | 100 | 100 |
| lib/math/field.ts | 4 | 100 | 100 | 100 | 100 |
| lib/math/point.ts | 3 | 97.26 | 90.69 | 100 | 100 |
| **Overall** | **77** | **97.72** | **94.33** | **100** | **99.48** |

V8 measures TypeScript only. The longest checked file was 233 lines, the longest function 44 lines
and the longest line 110 characters.

## Production build

| Asset | Raw bytes | Node gzip bytes | Vite gzip |
|---|---:|---:|---:|
| JavaScript | 23,444 | 10,149 | 10.18 kB |
| CSS | 6,108 | 2,331 | 2.33 kB |

Node’s `gzipSync` and Vite reported slightly different compressed sizes. Both put JavaScript below 100 kB.

## Exact results

| Case | Output |
|---|---|
| `shortHex(0x1fn)` | `0x1f` |
| `shortHex` on the brief’s 64-digit vector | `0x934b1ea10a4b…210ee3d8` |
| `decise(0.3334, 3)` | `"0.333"` |
| `projectCrackSeconds(300, 1920)` | `576` |
| `humanTime(0.4)` | under a second |
| `humanTime(45)` | 45 seconds |
| `humanTime(576)` | about 10 minutes |
| `humanTime(7200)` | about 2 hours |

**Seeded wallet** — “Recovered key matches the wallet: ✓ yes”. Both recovered values matched exactly.

- k = `0xc14d9fce32ed65af0270847400376f4e49fa723ae9875b03517bcf3e460d068b`
- d = `0x1d3343718ddb818eecf1357a84844bdb269e21d8316fcb65a79a5cf86e296ef2`
- Broken r₁ = r₂ = `0xa8e751e2b6c5…63e61910`.
- Fixed r₁ = `0x7d2553c40d59…9c65876f` and r₂ = `0x6576bc6b7df2…41e81312`.
  Recovery returned `{ ok: false, reason: 'different-r' }`.

**Seeded RSA** — recovered `4821` in 14,334 iterations.

- n = `13980060234956417489` (64 bits), e = `65537`, ciphertext = `13730524550722182043`.
- p = `3444485041`, q = `4058679329`. Both tested prime and p × q = n.
- φ = `13980060227453253120`, d = `1475930187737446913`, message = `876098097`.
- The fresh-key test returned `{ ok: false, reason: 'budget', iterations: 10 }`.

**Unsalted passwords**

| User | Recovered | Guesses |
|---|---|---:|
| Mira | `river!` | 28 |
| Theo | `lemon42` | 284 |
| Jo | `river!` | 28 |
| Noor | `lamp2025` | 450 |

Mira and Jo had identical unsalted hashes and different salted hashes. At a fixed 300 ms per guess,
480 words × 4 users gave 1,920 derivations and an estimate of 576 seconds. Tests used low rounds for real
PBKDF2 and a stub to verify five 600,000-round requests. No full salted search ran on the page.

## Every string in `src/content/copy.ts`

- **nonceStory** — In December 2010, people recovered the PlayStation 3 signing key because it signed with the
  same secret number every time.
- **nonceStory2** — In August 2013, a weak random number generator on Android let thieves take Bitcoin from
  wallets the same way.
- **nonceFix** — RFC 6979 builds the secret number from the private key and the message, so two signatures
  never share one.
- **rsaSize** — A 2048-bit RSA key has about 112 bits of security; a 1024-bit key has 80 bits or less.
- **rsaReal** — The largest RSA number factored in public, RSA-250, is 829 bits, and a team finished it
  in 2020.
- **passwordFix** — OWASP says to give every password its own salt and to use a slow function; for PBKDF2 it
  recommends 600,000 rounds.
- **toySecrets** — `4821`, `7310`, `home`.

## Decisions and limits

- The brief put two helpers in protected `src/lib/`. I placed them directly in `src/`. The SVG helper uses
  `createElementNS` for SVG nodes. HTML nodes use `createElement` and text uses `textContent`.
- The initial RSA run uses `rsa` for key generation and `attack` for reproducible factoring. Button runs use
  browser randomness. A 20,000-iteration attempt can fail, so the page yields between attempts, counts all
  iterations and reports exhaustion after 512 attempts.
- I kept the required wording. The nonce claim assumes different messages. Signing the same message again
  repeats the signature. F7 specifically concerns RSA challenge numbers. F9 specifies PBKDF2-HMAC-SHA256.
- There was no existing `test/style.test.ts`. I added separate HTML and CSS checks.
