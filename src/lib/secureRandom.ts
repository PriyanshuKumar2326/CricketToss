import 'react-native-get-random-values';

type CryptoApi = {
  getRandomValues: (values: Uint8Array) => Uint8Array;
};

/** Async byte API backed by the native crypto.getRandomValues polyfill. */
export const Crypto = {
  async getRandomBytesAsync(byteCount: number): Promise<Uint8Array> {
    if (!Number.isInteger(byteCount) || byteCount < 0 || byteCount > 65536) {
      throw new RangeError('Random byte count must be an integer between 0 and 65536.');
    }

    const cryptoApi = (globalThis as typeof globalThis & { crypto?: CryptoApi }).crypto;
    if (!cryptoApi || typeof cryptoApi.getRandomValues !== 'function') {
      throw new Error('The native secure random source is unavailable.');
    }

    return cryptoApi.getRandomValues(new Uint8Array(byteCount));
  },
};
