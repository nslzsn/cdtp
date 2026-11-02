import * as Crypto from 'expo-crypto';

import { canonicalJson } from '@/core/log/canonicalJson';

export function sha256(text: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);
}

export function sha256Canonical(value: unknown): Promise<string> {
  return sha256(canonicalJson(value));
}
