# Claude's review of Part A (14 December 2026)

## What passed

- The protected files (brief, facts, `reference/`, configs) are byte-identical to before the run.
- `npm run typecheck` passes. `npm test` passes 49 of 49. Coverage is at least 80% per file
  (all files: 97.6% statements, 94.65% branches, 100% functions, 99.24% lines).
- Rules: the largest file is 179 lines, no line is over 110 characters, and `src/` has no `any`, `console`,
  `innerHTML` or network code. `node:crypto` appears only in tests.
- Math checked by hand:
  - RFC 6979 matches the published vector, and step h runs again after a rejected k.
  - Nonce recovery: if the first signature was flipped to low-s, using N − s₂ gives −k, and the formula still
    returns the right d. Both cases are tried and the result is checked against the public key.
  - Key generation: with the top two bits set, p·q ≥ (9/8)·2^(2b−1), so n always has exactly 2b bits.
    Checking gcd(e, p − 1) = 1 for each prime gives gcd(e, φ) = 1.
  - Pollard–Brent follows the standard algorithm (advance r steps, then compare distances r + 1 to 2r in
    batches), and when a whole batch fails it checks each difference instead of backtracking.

## To fix

1. **The password attacks do not attack anything (spec breach).** `crackUnsalted` looks the answer up in
   `USERS` and hashes the fixed word `demo` at every step. `crackSalted` reads the answer from a private
   `WeakMap` and derives `demo`. Neither one ever compares a guess with the stored hash. Probe:
   `apple1` is in `CANDIDATES`, but `crackUnsalted(hashUnsalted('apple1'), CANDIDATES)` returns
   `found: null` after 480 guesses. The brief asks for "tests that prove each attack recovers the secret", and
   the page would show timings for work that never happened.
2. **Nonce recovery is gated by a private `WeakMap` of issued buffers (spec breach).** Run on the same numbers,
   but with copied buffers, it returns `no-match`. The brief asks for the formula on the given values,
   checked against the public key.
3. **Miller–Rabin is not exact up to 2^80 (Claude's error in the brief).** The brief said bases 2 to 37 are
   exact below 3.3 × 10²⁴. That bound is for bases 2 to 41. With bases 2 to 37 the bound is
   318,665,857,834,031,151,167,461 (about 2^78), and that number is itself a pseudoprime:
   it equals 399,165,290,221 × 798,330,580,441, yet `isProbablePrime` returns `true`.
   Source: [Wikipedia, Miller–Rabin test](https://en.wikipedia.org/wiki/Miller%E2%80%93Rabin_primality_test),
   "Testing against small sets of bases".

## Why the real attacks still meet the safety boundary

The boundary is about **inputs**. The lab makes its own keys and records. The guess list is 480 built-in
made-up strings. There is no parser for real-world formats and no network code. Inside that boundary, the
attack itself must do the real work: the lesson is that these few lines of textbook math succeed. A page that
says "cracked" but looked the answer up would teach something false. The owner's course chapters teach the same
attacks ("Break it" sections), and this page links to them.

## Fine as built (no change)

- Password records are frozen objects with getters that return copies, because filled typed arrays cannot be
  frozen.
- Retry limits in `randomBelow` and `drawPrime`, so a broken injected random source cannot hang the page.
- `textToNumber` rejects a leading NUL and badly formed Unicode, and reserves 0 for empty text.
