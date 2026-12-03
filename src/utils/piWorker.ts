export interface PiComputeResult {
  digits: string; // '3' followed by fractional digits
  fractionCount: number;
  elapsedMs: number;
}

const WORKER_SOURCE = `
function bs(a, b) {
  if (b - a === 1n) {
    let Pab, Qab, Tab;
    if (a === 0n) {
      Pab = 1n;
      Qab = 1n;
    } else {
      Pab = (6n * a - 5n) * (2n * a - 1n) * (6n * a - 1n);
      Qab = a * a * a * 10939058860032000n;
    }
    Tab = Pab * (13591409n + 545140134n * a);
    if (a & 1n) Tab = -Tab;
    return [Pab, Qab, Tab];
  }
  const m = (a + b) >> 1n;
  const left = bs(a, m);
  const right = bs(m, b);
  return [left[0] * right[0], left[1] * right[1], right[1] * left[2] + left[0] * right[2]];
}

function isqrt(n) {
  if (n < 2n) return n;
  const bits = n.toString(2).length;
  let x = 1n << BigInt((bits + 1) >> 1);
  while (true) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

self.onmessage = function(ev) {
  const { id, fractionCount } = ev.data;
  try {
    const t0 = performance.now();
    const terms = BigInt(Math.floor(fractionCount / 14.181647462725477) + 2);
    const res = bs(0n, terms);
    const Q = res[1];
    const T = res[2];
    const guard = 24;
    const one = 10n ** BigInt(fractionCount + guard);
    const sqrt10005 = isqrt(10005n * one * one);
    const pi = (Q * 426880n * sqrt10005) / T;
    const digits = pi.toString().slice(0, fractionCount + 1);
    const elapsedMs = Math.round(performance.now() - t0);
    self.postMessage({ id, digits, fractionCount, elapsedMs });
  } catch (err) {
    self.postMessage({
      id,
      error: err && err.message ? err.message : 'Error calculando dígitos de Pi'
    });
  }
};
`;

export function createPiWorker(): Worker {
  const blob = new Blob([WORKER_SOURCE], { type: 'application/javascript' });
  const url = URL.createObjectURL(blob);
  const worker = new Worker(url);
  // Revoke after a short delay once worker script is loaded
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  return worker;
}

export function formatScientificPiCount(count: number): string {
  if (count <= 0) return '0';
  const exp = Math.floor(Math.log10(count));
  const mant = count / Math.pow(10, exp);
  return `${mant.toFixed(6)}E+${exp}`;
}
