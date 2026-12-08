import { describe, expect, it } from '@jest/globals';
import { getNextCoinResult } from './coinToss';

const cyclingByteSource = (range: number) => {
  let nextByte = 0;
  return async (byteCount: number) => {
    expect(byteCount).toBe(1);
    const bytes = new Uint8Array([nextByte % range]);
    nextByte += 1;
    return bytes;
  };
};

describe('secure weighted coin toss', () => {
  it('uses an even split for the first 10,000 tosses', async () => {
    const randomBytesAsync = cyclingByteSource(256);
    let heads = 0;
    let tails = 0;

    for (let index = 0; index < 10_000; index += 1) {
      const result = await getNextCoinResult(null, randomBytesAsync);
      if (result === 'heads') heads += 1;
      else tails += 1;
    }

    expect(heads).toBe(5000);
    expect(tails).toBe(5000);
  });

  const transitions = [
    { previous: 'heads', opposite: 'tails' },
    { previous: 'tails', opposite: 'heads' },
  ] as const;

  transitions.forEach(({ previous, opposite }) => {
    it(`changes from ${previous} to ${opposite} 90% of the time`, async () => {
      const randomBytesAsync = cyclingByteSource(250);
      let changes = 0;
      let repeats = 0;

      for (let index = 0; index < 10_000; index += 1) {
        const result = await getNextCoinResult(previous, randomBytesAsync);
        if (result === opposite) changes += 1;
        else repeats += 1;
      }

      expect(changes).toBe(9000);
      expect(repeats).toBe(1000);
    });
  });
});
