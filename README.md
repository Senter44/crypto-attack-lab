# Break it yourself

One browser page shows three mistakes using locally generated teaching data. Reuse a signing nonce,
factor a tiny RSA modulus, and compare fast unsalted hashes with salted PBKDF2 records. Each panel runs
on load. Use **Break it** to repeat a run or **New wallet** and **New key** to change the example.

With Node 24 and the existing dependencies, run `npm run dev` and open the localhost URL it prints.
Use a secure context for Web Crypto. The salted search time is an estimate from one measured guess.
The page accepts no external keys, wallets or password lists. The code is educational and variable-time.

Run `npm run typecheck`, `npm test`, `npm run coverage` and `npm run build` to check the project.
The static build goes to `dist/`.

OpenAI Codex built the page and most of Part A. Claude reviewed Part A, implemented the password
comparisons and final nonce recovery, corrected the primality bases and updated the affected tests.

- [Part A brief](docs/part-a-brief.md)
- [Claude’s Part A review](docs/part-a-review.md)
- [Part B brief](docs/part-b-brief.md)
- [Part B report](docs/part-b-codex-report.md)
