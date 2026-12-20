/**
 * Ausgleichsrechnung der Gezeitenkonstanten aus PEGELONLINE-Minutenwerten (Spec Töwerland, Tide).
 * Aufruf: npx tsx data-tools/tide_fit.ts <pegel.json> <ausgabe.json> detrend
 * <pegel.json> = Antwort von .../stations/<uuid>/W/measurements.json?start=P31D
 * (Werte in cm über Pegelnull; Pegelnull Norderney Riffgat = −5,00 m NHN → minus 500).
 * Gekoppelte Gruppen: Teiltiden, die sich in 31 Tagen nicht trennen lassen, mit festen Verhältnissen.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { waterLevel, extrema, type TideModel } from "../src/logic/tide.ts";
const raw: { timestamp: string; value: number }[] = JSON.parse(
  readFileSync(process.argv[2]!, "utf8"),
);
const pts = raw
  .map((r) => ({ ms: Date.parse(r.timestamp), h: r.value - 500 }))
  .filter((p, i) => i % 10 === 0 && Number.isFinite(p.h));
{
  const all0 = raw.map((r) => ({ ms: Date.parse(r.timestamp), h: r.value - 500 }));
  const W = 1490 / 2; // halbe 24h50-Fenster in Minuten
  const pre: number[] = [0];
  for (const q of all0) pre.push(pre[pre.length - 1]! + q.h);
  let lo = 0,
    hi = 0;
  const step = 10;
  for (const p of pts) {
    while (all0[lo]!.ms < p.ms - W * 60000) lo++;
    while (hi < all0.length && all0[hi]!.ms <= p.ms + W * 60000) hi++;
    (p as { surge?: number }).surge = (pre[hi]! - pre[lo]!) / (hi - lo);
  }
  void step;
}
const MEAN = process.argv[4] === "detrend";
if (MEAN) {
  const m0 = pts.reduce((s2, p) => s2 + (p as { surge?: number }).surge!, 0) / pts.length;
  for (const p of pts) p.h -= (p as { surge?: number }).surge! - m0;
}
const groups: [string, number][][] = [
  [["M2", 1]],
  [
    ["S2", 1],
    ["K2", 0.27],
  ],
  [
    ["N2", 1],
    ["NU2", 0.19],
    ["2N2", 0.13],
  ],
  [["MU2", 1]],
  [["L2", 1]],
  [
    ["K1", 1],
    ["P1", 0.33],
  ],
  [["O1", 1]],
  [["M4", 1]],
  [["MS4", 1]],
  [["MN4", 1]],
  [["M6", 1]],
  [["2MS6", 1]],
  [["M8", 1]],
];
const basis = (ms: number) => {
  const row = [1];
  for (const g of groups)
    for (const ph of [0, 90]) {
      const m: TideModel = {
        z0: 0,
        source: "",
        constituents: g.map(([name, a]) => ({ name, amp: a, phase: ph })),
      };
      row.push(waterLevel(m, ms));
    }
  return row;
};
const n = 1 + groups.length * 2;
const A = Array.from({ length: n }, () => new Array(n).fill(0));
const b = new Array(n).fill(0);
for (const p of pts) {
  const r = basis(p.ms);
  for (let i = 0; i < n; i++) {
    b[i] += r[i]! * p.h;
    for (let j = 0; j < n; j++) A[i]![j] += r[i]! * r[j]!;
  }
}
// Gauss
for (let i = 0; i < n; i++) {
  let mx = i;
  for (let k = i + 1; k < n; k++) if (Math.abs(A[k]![i]) > Math.abs(A[mx]![i])) mx = k;
  [A[i], A[mx]] = [A[mx]!, A[i]!];
  [b[i], b[mx]] = [b[mx], b[i]];
  for (let k = 0; k < n; k++)
    if (k !== i) {
      const f = A[k]![i] / A[i]![i];
      for (let j = i; j < n; j++) A[k]![j] -= f * A[i]![j];
      b[k] -= f * b[i];
    }
}
const x = b.map((v, i) => v / A[i]![i]);
const cons: { name: string; amp: number; phase: number }[] = [];
groups.forEach((g, k) => {
  const a = x[1 + 2 * k]!,
    s = x[2 + 2 * k]!;
  const amp = Math.hypot(a, s);
  const ph = ((Math.atan2(s, a) * 180) / Math.PI + 360) % 360;
  for (const [name, f] of g)
    cons.push({ name, amp: Math.round(amp * f * 10) / 10, phase: Math.round(ph) });
});
const model: TideModel = { z0: Math.round(x[0]! * 10) / 10, source: "", constituents: cons };
let se = 0;
for (const p of pts) se += (waterLevel(model, p.ms) - p.h) ** 2;
console.log(JSON.stringify(model, null, 1), "rms", Math.sqrt(se / pts.length).toFixed(1));
// measured extrema from 1-min data, smoothed 15 min
const all = raw.map((r) => ({ ms: Date.parse(r.timestamp), h: r.value - 500 }));
const sm = all.map((p, i) => {
  let s = 0,
    c = 0;
  for (let k = -15; k <= 15; k++) {
    const q = all[i + k];
    if (q && Math.abs(q.ms - p.ms) <= 15 * 60000) {
      s += q.h;
      c++;
    }
  }
  return { ms: p.ms, h: s / c };
});
const meas: { ms: number; level: number; kind: string }[] = [];
for (let i = 60; i < sm.length - 60; i++) {
  const w = sm.slice(i - 60, i + 61).map((q) => q.h);
  const h = sm[i]!.h;
  if (
    h === Math.max(...w) &&
    (meas.length === 0 || sm[i]!.ms - meas[meas.length - 1]!.ms > 3 * 3600000)
  )
    meas.push({ ms: sm[i]!.ms, level: Math.round(h), kind: "hoch" });
  else if (
    h === Math.min(...w) &&
    (meas.length === 0 || sm[i]!.ms - meas[meas.length - 1]!.ms > 3 * 3600000)
  )
    meas.push({ ms: sm[i]!.ms, level: Math.round(h), kind: "niedrig" });
}
const pred = extrema(model, all[0]!.ms, all[all.length - 1]!.ms);
const diffs: number[] = [];
const hd: number[] = [];
for (const m of meas) {
  const p = pred
    .filter((q) => q.kind === m.kind)
    .sort((u, v) => Math.abs(u.ms - m.ms) - Math.abs(v.ms - m.ms))[0]!;
  diffs.push((p.ms - m.ms) / 60000);
  hd.push(p.level - m.level);
}
console.log(
  "n meas",
  meas.length,
  "pred",
  pred.length,
  "timeerr max",
  Math.max(...diffs.map(Math.abs)).toFixed(0),
  "mean abs",
  (diffs.reduce((s, d) => s + Math.abs(d), 0) / diffs.length).toFixed(1),
  "level err max",
  Math.max(...hd.map(Math.abs)),
);
writeFileSync(process.argv[3]!, JSON.stringify({ model, meas }, null, 1));
