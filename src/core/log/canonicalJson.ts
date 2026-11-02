// Canonical JSON: anahtarlar sıralı, sayılar sabit hassasiyette.
// Aynı veri her zaman aynı string'i (ve dolayısıyla aynı hash'i) üretir.

const NUMBER_DIGITS = 6;

function canonicalNumber(n: number): string {
  if (!Number.isFinite(n)) {
    throw new Error(`canonicalJson: sonlu olmayan sayı (${n})`);
  }
  if (Number.isInteger(n)) return String(n);
  // toFixed sonrası Number() ile gereksiz sondaki sıfırlar atılır.
  const fixed = Number(n.toFixed(NUMBER_DIGITS));
  return Object.is(fixed, -0) ? '0' : String(fixed);
}

export function canonicalJson(value: unknown): string {
  if (value === null) return 'null';
  switch (typeof value) {
    case 'number':
      return canonicalNumber(value);
    case 'string':
    case 'boolean':
      return JSON.stringify(value);
    case 'object': {
      if (Array.isArray(value)) {
        return `[${value.map((v) => canonicalJson(v)).join(',')}]`;
      }
      const obj = value as Record<string, unknown>;
      const keys = Object.keys(obj)
        .filter((k) => obj[k] !== undefined)
        .sort();
      return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(',')}}`;
    }
    default:
      throw new Error(`canonicalJson: desteklenmeyen tip (${typeof value})`);
  }
}
