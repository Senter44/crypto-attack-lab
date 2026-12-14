# Facts for the attack lab (checked 14 December 2026)

Every outside fact on the page must come from this file. Claude opened each source on the date above.
Text written for the page may explain the math, but it must not add new facts, numbers, dates or names.

## Real incidents

| ID | Fact | Source |
|---|---|---|
| F1 | In December 2010, fail0verflow announced that they had recovered the ECDSA private key Sony used to sign PlayStation 3 software. It worked because Sony's k was static instead of random. | [Wikipedia: ECDSA, Security](https://en.wikipedia.org/wiki/Elliptic_Curve_Digital_Signature_Algorithm#Security) |
| F2 | The talk was "Console Hacking 2010" at the 27th Chaos Communication Congress (27C3) in December 2010. | [media.ccc.de: Console Hacking 2010](https://media.ccc.de/v/27c3-4087-en-console_hacking_2010) |
| F3 | On 11 August 2013, bitcoin.org warned that a weakness in Android's secure random number generator made Android Bitcoin wallets vulnerable to theft. | [bitcoin.org alert, 2013-08-11](https://bitcoin.org/en/alert/2013-08-11-android) |
| F4 | That failure in random number generation caused users of Android Bitcoin wallets to lose funds in August 2013. | [Wikipedia: ECDSA, Security](https://en.wikipedia.org/wiki/Elliptic_Curve_Digital_Signature_Algorithm#Security) |

## Standards and numbers

| ID | Fact | Source |
|---|---|---|
| F5 | RFC 6979 (T. Pornin, August 2013) derives the per-signature value k deterministically from the private key and the message hash, using HMAC_DRBG, instead of generating it at random. | [RFC 6979](https://www.rfc-editor.org/rfc/rfc6979) |
| F6 | NIST rates RSA with a 2048-bit modulus at 112 bits of security strength, and a 1024-bit modulus at 80 bits or less. | [NIST SP 800-57 Part 1 Rev. 5 (May 2020), Table 2](https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final) |
| F7 | The largest RSA challenge number factored in public is RSA-250: 250 decimal digits (829 bits), factored on 28 February 2020. | [Wikipedia: RSA numbers](https://en.wikipedia.org/wiki/RSA_numbers) |
| F8 | OWASP recommends Argon2id first, with at least 19 MiB of memory, 2 iterations and 1 degree of parallelism. | [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) |
| F9 | For PBKDF2-HMAC-SHA256, OWASP recommends 600,000 iterations. | [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) |
| F10 | OWASP: a unique salt must be added to each password, so attackers cannot use precomputed tables and must crack hashes one at a time. | [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) |

## Course chapters (the owner's own lessons; link, do not copy)

| Attack | Chapter | Link |
|---|---|---|
| Nonce reuse | Encryption 11 · Signatures and the cost of repeating a nonce | https://senter44.github.io/learning-notes/encryption/11-signatures.html#breakit |
| Tiny RSA key | Encryption 09 · RSA, and why encoding matters | https://senter44.github.io/learning-notes/encryption/09-rsa.html#breakit |
| Weak password hash | Encryption 08 · HMAC, key derivation and passwords | https://senter44.github.io/learning-notes/encryption/08-hmac-kdf-passwords.html#passwords |

## Do not say

- Do not give attack speeds for graphics cards or other hardware: this file has no source for them.
- Do not say PBKDF2 is the best choice. It is used here because browsers support it; OWASP lists Argon2id
  first (F8).
- Do not call the lab's code safe for real keys. It is educational, variable-time code.
