# Part A brief for Codex: the attack library

You are Codex, building Part A of a public teaching page: **"Break it yourself: three crypto mistakes and
their fixes."** Part A is the logic only: three attacks written as pure TypeScript functions, with the tests
written first. There is no page in Part A. Afterwards Claude will read every file, run the tests and check
the math by hand. Part B (the page) comes after that review.

Before you start, read:
- this brief, all of it;
- `docs/facts.md`: the only source of outside facts. Part A needs few facts, but use its numbers (F9);
- `reference/from-04/`: files copied from the owner's own project `mini-bitcoin-typescript`. Port what you
  need from them (see "Shared math" below).

Work only inside this folder (`site/`). There is no network access; do not install packages and do not fetch
URLs. Do not run git: save your files and Claude will commit them. Do not edit `docs/facts.md`, this brief,
or anything in `reference/`.

## The idea in one line

Each attack shows **why** a crypto rule exists, by breaking code that ignores the rule, then showing the fix.

| # | Mistake | What the attack recovers | The fix |
|---|---|---|---|
| 1 | ECDSA: the same nonce k used for two signatures | the private key | RFC 6979 deterministic nonces (F5) |
| 2 | RSA with a tiny modulus (64 bits) | the two primes, then the private key, then the message | a 2048-bit or larger key (F6) |
| 3 | Passwords stored as fast, unsalted SHA-256 | the passwords, from a guess list | a unique salt and a slow KDF (F9, F10) |

## Safety boundary (part of the spec, tested)

- Toy keys and generated data only. The library makes its own keys, messages and password records.
- No parser for real-world formats: no WIF, DER, PEM, addresses, transaction or hash-dump import. Inputs are
  `bigint` and `Uint8Array` values that the lab itself produced.
- No network code of any kind. No `fetch`, no `XMLHttpRequest`, no WebSocket.
- Every file of shared math starts with this comment: `Educational, variable-time code: not for real keys.`

## Already set up by Claude

- `package.json` scripts: `dev`, `build`, `preview`, `test`, `coverage`, `typecheck`.
- Tools in `node_modules`: TypeScript, Vite, Vitest with v8 coverage, jsdom, `@types/node`. Nothing else.
- `tsconfig.json` (strict, `moduleResolution: "Bundler"`, `allowImportingTsExtensions`, `erasableSyntaxOnly`,
  `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), `vite.config.ts` (`base: './'`), and
  `vitest.config.ts` (tests in `test/**/*.test.ts`; coverage per file at 80% for `src/**/*.ts`).

Node is version 24. Because of `erasableSyntaxOnly`: no `enum`, no `namespace`, no constructor parameter
properties. Relative imports keep their `.ts` extension.

## Rules for all code

- Write each test file before the code it tests. Run it, see it fail, then write the code.
- Files under 400 lines. Functions under 50 lines. Lines at most 110 characters.
- No `any`. No `console` in `src/`. No `innerHTML` anywhere.
- Immutable data: return new objects and freeze exported constants and results (`Object.freeze`).
- Errors: throw `RangeError` or `TypeError` with a clear message. Never return a wrong answer quietly.
- Randomness is always injected (see `random.ts`), so every test is repeatable.
- `node:crypto` may be used **only in tests**, as an independent check (an "oracle"). Never in `src/`.
- Coverage at least 80% per file for lines, functions, branches and statements.

## Files to create

```
src/lib/math/field.ts        P, N, mod, modInverse, modPow           (port of reference/from-04/field.ts)
src/lib/math/point.ts        secp256k1 points: G, add, multiply, ... (port of point.ts)
src/lib/math/bytes.ts        bytes <-> bigint, hex, concat           (port of bytes.ts and writer.ts concat)
src/lib/hash/sha256.ts       pure SHA-256                            (port of hashes/sha256.ts, padding.ts)
src/lib/hash/hmac.ts         pure HMAC-SHA-256                       (port of hashes/hmac.ts)
src/lib/random.ts            Random type, browserRandom, seededRandom, randomBelow
src/lib/attacks/nonce-reuse.ts
src/lib/attacks/tiny-rsa.ts
src/lib/attacks/password-hash.ts
src/lib/config.ts            page constants (below)
test/*.test.ts               one test file per source file at least
docs/part-a-codex-report.md  your report (see the end)
```

### Shared math (ports)

Port the files above from `reference/from-04/`. Keep the behaviour; adapt imports and add the header comment.
Put this line under the header too: `Adapted from the owner's mini-bitcoin-typescript.`
`reference/from-04/ecdsa.ts` uses `node:crypto` for HMAC: your port must use the pure `hmac.ts` instead, so
the code runs in a browser.

### `random.ts`

- `type Random = (byteCount: number) => Uint8Array`.
- `browserRandom`: uses `globalThis.crypto.getRandomValues`.
- `seededRandom(seed: string): Random`: deterministic, for tests and for reproducible demos. Build it from the
  pure SHA-256 in counter mode: block i is `SHA-256(seed || i as 4 bytes)`.
- `randomBelow(max: bigint, random: Random): bigint`: uniform in `[0, max)` by rejection sampling. Throws
  for `max <= 0n`.

## Attack 1: nonce reuse (`attacks/nonce-reuse.ts`)

ECDSA over secp256k1. With hash value z, private key d, nonce k and R = kG:
`r = R.x mod N` and `s = k⁻¹ (z + r·d) mod N`.

If two signatures share k, they share r. Then
`k = (z₁ − z₂) / (s₁ − s₂) mod N` and `d = (s₁·k − z₁) / r mod N`.

Functions:
- `signWithNonce(hash32, d, k): Signature`: the **broken** signer. Uses the caller's k. Returns the raw s
  (no low-s change). Throws for a hash that is not 32 bytes, or d or k outside `1 ≤ x < N`.
- `signDeterministic(hash32, d): Signature`: the **fixed** signer. RFC 6979 nonce from the pure HMAC, then
  low-s, exactly like `reference/from-04/ecdsa.ts`.
- `verifySignature(sig, hash32, publicKey): boolean`: port of `verify`.
- `recoverKeyFromNonceReuse(first, second, publicKey): NonceReuseResult`, where `first` and `second` are
  `{ hash32, signature }`. Result:
  `{ ok: true, k, d, steps }` or `{ ok: false, reason: 'different-r' | 'same-message' | 'no-match' }`.
  - Different r: return `different-r` (the attack does not apply).
  - Same z: return `same-message` (two copies of one signature reveal nothing).
  - A signer may have replaced s with N − s (low-s). So try both `t = s₂` and `t = N − s₂` in place of s₂;
    skip a choice when `s₁ − t ≡ 0`. Accept a candidate d only if `d·G` equals `publicKey`.
  - If neither choice matches, return `no-match`.
  - `steps` holds the numbers the page will show: `z1, z2, s1, s2Used, r, k, d`.

Tests (write first):
1. `signDeterministic` matches the published vector: private key 1, message hash SHA-256 of the ASCII text
   `Satoshi Nakamoto` gives
   `r = 0x934b1ea10a4b3c1757e2b0c017d0b6143ce3c9a7e6a4a49860d7a6ab210ee3d8` and
   `s = 0x2442ce9d2b916064108014783e923ec36b49743e2ffa1c4496f01a512aafd9e5`.
2. Signatures from `signWithNonce` **verify as valid**. (This is the lesson: nobody can see the flaw.)
3. Recovers d for 30 seeded cases (random d, k and two different messages), including cases where the first,
   the second or both signatures were changed to low-s.
4. Two messages signed by `signDeterministic` have different r, and the attack returns `different-r`.
5. One message signed twice with the same k returns `same-message`.
6. A wrong public key returns `no-match`.
7. Range errors: d or k equal to 0n or N, and a 31-byte hash.
8. Oracle: the pure SHA-256 equals `node:crypto` for 100 seeded random inputs of lengths 0 to 200 bytes; the
   pure HMAC equals `createHmac('sha256', …)` for 50 seeded cases, including keys longer than 64 bytes.

## Attack 2: tiny RSA key (`attacks/tiny-rsa.ts`)

Functions:
- `isProbablePrime(n: bigint): boolean`: Miller–Rabin with the fixed bases 2, 3, 5, 7, 11, 13, 17, 19, 23,
  29, 31, 37. With these bases the answer is exact for every n below 3.3 × 10²⁴. Throw a `RangeError` for
  `n >= 2n ** 80n`, so the function is never used outside that range.
- `generateTinyKey(modulusBits, random)`: `modulusBits` is even and between 24 and 80. Draw p and q of
  `modulusBits / 2` bits each with the **top two bits set**, so n has exactly `modulusBits` bits. Require
  p ≠ q, e = 65537 and gcd(e, φ) = 1 (draw again otherwise). Return frozen
  `{ publicKey: { n, e }, privateKey: { n, d, p, q } }`.
- `textToNumber(text)` and `numberToText(m)`: UTF-8 bytes, big-endian. `numberToText` throws on bytes that
  are not valid UTF-8.
- `encrypt(m, publicKey)` and `decrypt(c, privateKey)`: textbook RSA. `encrypt` throws unless `0 ≤ m < n`.
- `factorPollardBrent(n, random, maxIterations)`: Brent's version of Pollard's rho. Returns
  `{ ok: true, p, q, iterations }` with p ≤ q, or `{ ok: false, reason: 'prime' | 'budget', iterations }`.
  Even n returns 2 at once. It must stop at `maxIterations`; it must never loop forever.
- `breakTinyRsa(publicKey, ciphertext, random, maxIterations)`: factor n, compute φ, d and the message.
  Returns `{ ok: true, p, q, phi, d, message, iterations }` or the failure from the factoring step.

Tests (write first):
1. Primes: 2, 3, 65537, 2³¹ − 1, 2⁶¹ − 1 are prime. Composites: 1, 0, 561, 41041, 825265, 321197185 and
   3215031751 are not. 3825123056546413051 is not prime (it fools every base up to 23).
2. Oracle: for every n from 0 to 5,000, `isProbablePrime` equals plain trial division.
3. Keys: 40 seeded keys at 32, 48 and 64 bits. n has exactly that bit length, p ≠ q, both prime, and
   e·d ≡ 1 (mod φ).
4. Round trip: the text `PIN4821` with a 64-bit key.
5. `breakTinyRsa` recovers the message for 20 seeded keys at each of 32, 48 and 64 bits.
6. Budget: with `maxIterations = 50` on an 80-bit key, the result is `ok: false, reason: 'budget'`.
7. `encrypt` throws for m = n and for a negative m. `generateTinyKey` throws for 23, 25 and 82 bits.

## Attack 3: weak password storage (`attacks/password-hash.ts`)

Data (made up for the lab; never a real leaked list):
- `CANDIDATE_WORDS`: 40 everyday English words. `CANDIDATE_ENDINGS`: 12 endings, the first one empty
  (for example `''`, `'1'`, `'123'`, `'!'`, `'2024'`, `'2025'`).
- `CANDIDATES`: every word followed by every ending, in a fixed order: **480** strings, all different.
- `USERS`: four made-up users. Each password is in `CANDIDATES`. Two users share the same password.

Functions:
- `hashUnsalted(password): string`: lowercase hex of SHA-256 over the UTF-8 bytes (pure SHA-256).
- `deriveSalted(password, salt, iterations): Promise<Uint8Array>`: PBKDF2-HMAC-SHA-256, 32 bytes, through
  `globalThis.crypto.subtle`.
- `makeSaltedRecord(password, iterations, random)`: a 16-byte random salt per record. Returns frozen
  `{ salt, iterations, hash }`.
- `crackUnsalted(targetHex, candidates)`: returns `{ found: string | null, guesses }`. It stops at the first
  match, so `guesses` is the 1-based position of the match.
- `crackSalted(record, candidates, options)`: async. Options: `signal?: AbortSignal` and
  `onProgress?: (guesses: number) => void`, called at most once every 10 guesses. Returns
  `{ found: string | null, guesses, aborted }`.

The library measures no time. The page will time the attacks with `performance.now()` in Part B.

Tests (write first):
1. `CANDIDATES` has 480 different strings; every user's password is among them; exactly two users share one.
2. The two users with the same password have the same unsalted hash and different salted records.
3. Oracle: `deriveSalted` equals `node:crypto` `pbkdf2Sync(…, 'sha256')` for 10 seeded cases with low
   iteration counts (1, 2, 1000).
4. `crackUnsalted` finds every user's password, with `guesses` equal to its position plus one. A hash that is
   not in the list returns `found: null` and `guesses: 480`.
5. `crackSalted` with 1,000 iterations finds a user's password.
6. Aborting through `AbortController` after a few guesses stops early with `aborted: true`.
7. `onProgress` is called with growing counts.

## Page constants (`config.ts`)

```ts
export const PAGE_RSA_BITS = 64;
export const RSA_SIZE_LADDER = Object.freeze([32, 40, 48, 56, 64, 72, 80]);
export const PAGE_PBKDF2_ITERATIONS = 600_000; // OWASP, docs/facts.md F9
```

A test checks these exact values.

## Part B, for context only (do not build it now)

One page with a short hero and three panels. Each panel has the same four steps: **the broken code** (a short
excerpt), **break it** (a button that runs the attack on fresh toy data and shows each number), **the fix**
(the same attack failing against the fixed code), and **learn more** (the course chapter from
`docs/facts.md`). Claude will write that brief after reviewing Part A.

## When you finish

1. `npm run typecheck`, `npm test` and `npm run coverage` must all pass.
2. Write `docs/part-a-codex-report.md`: the files you made, test counts per file, the coverage table, every
   place you changed or skipped something in this brief and why, and anything you are unsure about.
   Report honestly: if something fails or is missing, say so.
