// Educational, variable-time code: not for real keys.
// Adapted from the owner's mini-bitcoin-typescript.
import { pureSha256 } from './sha256.ts';
import { concat } from '../math/bytes.ts';

/** RFC 2104: SHA256((K xor opad) || SHA256((K xor ipad) || message)). */
export function pureHmacSha256(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockKey = new Uint8Array(64);
  blockKey.set(key.length > 64 ? pureSha256(key) : key);
  const innerPad = blockKey.map(byte => byte ^ 0x36);
  const outerPad = blockKey.map(byte => byte ^ 0x5c);
  return pureSha256(concat(outerPad, pureSha256(concat(innerPad, message))));
}
