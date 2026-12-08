import { Crypto } from './secureRandom';

export type CoinResult = 'heads' | 'tails';
export type RandomBytesAsync = (byteCount: number) => Promise<Uint8Array>;

async function getUniformDigit(randomBytesAsync: RandomBytesAsync): Promise<number> {
  // 250 is the largest multiple of ten below 256, so rejection avoids modulo bias.
  for (let attempt = 0; attempt < 32; attempt += 1) {
    const [byte] = await randomBytesAsync(1);
    if (byte === undefined) throw new Error('The secure random source returned no bytes.');
    if (byte < 250) return byte % 10;
  }

  throw new Error('Could not sample an unbiased random digit.');
}

export async function getNextCoinResult(
  previousResult: CoinResult | null,
  randomBytesAsync: RandomBytesAsync = Crypto.getRandomBytesAsync
): Promise<CoinResult> {
  if (previousResult === null) {
    const [byte] = await randomBytesAsync(1);
    if (byte === undefined) throw new Error('The secure random source returned no bytes.');
    return byte % 2 === 0 ? 'heads' : 'tails';
  }

  const shouldChange = (await getUniformDigit(randomBytesAsync)) < 9;
  if (!shouldChange) return previousResult;

  return previousResult === 'heads' ? 'tails' : 'heads';
}
