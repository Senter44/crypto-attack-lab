export function shortHex(value: bigint): string {
  const hex = value.toString(16);
  return '0x' + (hex.length > 20 ? hex.slice(0, 12) + '…' + hex.slice(-8) : hex);
}

export function decise(value: number, places: number): string {
  return value.toFixed(places);
}

export function projectCrackSeconds(msPerGuess: number, guessCount: number): number {
  if (![msPerGuess, guessCount].every(n => Number.isFinite(n) && n >= 0)) {
    throw new RangeError('Time and guess count must be finite and non-negative');
  }
  return msPerGuess * guessCount / 1000;
}

export function humanTime(seconds: number): string {
  if (seconds < 1) return 'under a second';
  const unit = seconds < 60 ? 'second' : seconds < 3600 ? 'minute' : seconds < 86400 ? 'hour' : 'day';
  const scale = { second: 1, minute: 60, hour: 3600, day: 86400 };
  const count = Math.round(seconds / scale[unit]);
  return (unit === 'second' ? '' : 'about ') + count + ' ' + unit + (count === 1 ? '' : 's');
}
