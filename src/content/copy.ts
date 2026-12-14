// F1
export const nonceStory =
  'In December 2010, people recovered the PlayStation 3 signing key because it signed with the ' +
  'same secret number every time.';

// F3, F4
export const nonceStory2 =
  'In August 2013, a weak random number generator on Android let thieves take Bitcoin from ' +
  'wallets the same way.';

// F5
export const nonceFix =
  'RFC 6979 builds the secret number from the private key and the message, so two signatures never ' +
  'share one.';

// F6
export const rsaSize =
  'A 2048-bit RSA key has about 112 bits of security; a 1024-bit key has 80 bits or less.';

// F7
export const rsaReal =
  'The largest RSA number factored in public, RSA-250, is 829 bits, and a team finished it in 2020.';

// F8, F9, F10
export const passwordFix =
  'OWASP says to give every password its own salt and to use a slow function; for PBKDF2 it ' +
  'recommends 600,000 rounds.';

export const toySecrets = Object.freeze(['4821', '7310', 'home']);
