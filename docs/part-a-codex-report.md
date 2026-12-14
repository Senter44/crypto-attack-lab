# Part A build report

Part A is the attack library: three attacks as pure TypeScript functions, tests first. All 51 tests pass,
`npm run typecheck` is clean, and coverage is at least 80% per file.

## Who built what

- **OpenAI Codex (gpt-6.3-astra)** built the whole library: the shared math ported from the owner's
  `mini-bitcoin-typescript` (field, secp256k1 points, bytes, SHA-256, HMAC), the seeded and browser random
  sources, the tiny-RSA attack (Miller–Rabin, key generation, Pollard–Brent factoring, message recovery) and
  its fix, the RFC 6979 deterministic-nonce fix, the password hashing and PBKDF2 code, the page constants, and
  the first draft of every test.
- **Claude** reviewed the build and then wrote two attack steps that Codex declined to implement: the body of
  `crackUnsalted` / `crackSalted` (hash each guess and compare with the stored hash) and the final, ungated
  `recoverKeyFromNonceReuse` (run the algebra on the given numbers and accept a key only when `d·G` equals the
  public key). Codex had left both working only against its own internal data; Claude made them do the real
  comparison, and updated the affected tests. Claude also corrected one error in its own brief: Miller–Rabin
  needs the 13 bases 2…41 to be exact below 2^80, not the 12 bases 2…37.

## Files

Source paths are relative to `src/lib/`. Coverage values are percentages; Vitest measures source files only.

| Source | Test file | Tests | Statements | Branches | Functions | Lines |
|---|---|---:|---:|---:|---:|---:|
| `math/field.ts` | `field.test.ts` | 4 | 100 | 100 | 100 | 100 |
| `math/point.ts` | `point.test.ts` | 3 | 97.26 | 90.69 | 100 | 100 |
| `math/bytes.ts` | `bytes.test.ts` | 3 | 100 | 100 | 100 | 100 |
| `hash/sha256.ts` | `sha256.test.ts` | 1 | 100 | 100 | 100 | 100 |
| `hash/hmac.ts` | `hmac.test.ts` | 1 | 100 | 100 | 100 | 100 |
| `random.ts` | `random.test.ts` | 4 | 100 | 100 | 100 | 100 |
| `attacks/nonce-reuse.ts` | `nonce-reuse.test.ts` | 8 | 93.33 | 91.11 | 100 | 95 |
| `attacks/tiny-rsa.ts` | `tiny-rsa.test.ts` | 15 | 96.24 | 93.97 | 100 | 100 |
| `attacks/password-hash.ts` | `password-hash.test.ts` | 11 | 98 | 95.83 | 100 | 100 |
| `config.ts` | `config.test.ts` | 1 | 100 | 100 | 100 | 100 |
| **Overall** | **10 files** | **51** | **97.34** | **94.01** | **100** | **99.22** |

## What the tests prove

- **Nonce reuse:** `signDeterministic` matches the published Satoshi Nakamoto vector. Signatures from the
  broken `signWithNonce` verify as valid. The attack recovers the private key for 30 seeded pairs, including
  every combination of low-s normalization, and from copied buffers and plain-object signatures. Different-r,
  same-message, a wrong public key and the point at infinity all return a clear non-result.
- **Tiny RSA:** the prime test agrees with trial division for every n up to 5,000 and rejects the 24-digit
  pseudoprime `399165290221 × 798330580441`. Keys at 32, 48 and 64 bits have the right bit length and valid
  exponents. The attack recovers the message at each size, and stops at its iteration budget.
- **Weak passwords:** the two users who share a password share an unsalted hash but not a salted one. PBKDF2
  agrees with Node for seeded cases. Both attacks recover `apple1`, a candidate password that no user has.
  A word absent from the list is never returned. The salted search honours `AbortSignal` and `onProgress`.

## Safety boundary (held)

The library makes its own keys, messages and password records. The guess list is 480 built-in invented
strings. There is no import of real-world key, address or hash-dump formats, and no network code. Within that
boundary the attacks do real work, which is the whole lesson; the owner's own course chapters teach the same
attacks and this lab links to them.

## Not covered

Browser behaviour and the Part B page are untested here; they come after this review.
