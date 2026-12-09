const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");
const analyze = require("../texture-worker.js");

const sample = [0, 0, 1, 1, 0, 0, 1, 1, 0, 2, 2, 2, 2, 2, 3, 3];
const defaults = { ng: 4, identity: true, first: true, glcm: true, extended: true,
  perDirection: true, symmetric: true, histBase: "2", glcmBase: "e", directions: [0, 45, 90, 135], distance: 1 };
const run = (pixels, width, height, options = {}) => analyze({ pixels, width, height, options: { ...defaults, ...options } });
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} ≠ ${expected}`);

test("histogram and Haralick reference values", () => {
  const { result: r } = run(sample, 4, 4);
  for (const [key, expected] of Object.entries({
    FO_mean: 1.25, FO_sd: 1.030776, FO_H_hist: 1.923795, FO_uniformity: 0.273438,
    FO_skewness: 0.171202, FO_excess_kurtosis: -1.197232,
    GLCM_ASM: 0.137539, GLCM_Energy: 0.370482, GLCM_CON: 0.951389, GLCM_IDM: 0.699306,
    GLCM_COR: 0.525833, GLCM_ENT: 2.112188, GLCM_045_CON: 0.444444, GLCM_135_CON: 1.777778,
  })) near(r[key], expected);
  near(run(sample, 4, 4, { sample: true }).result.FO_sd, 1.064581);
  const { matrix } = run(sample, 4, 4, { symmetric: false, directions: [0] });
  assert.deepEqual([...matrix], [2, 2, 1, 0, 0, 2, 0, 0, 0, 0, 3, 1, 0, 0, 0, 1]);
});

test("mask boundaries, uniform image and additive invariance", () => {
  const masked = run([1, -1, 2, 3], 2, 2, { local: true, window: 5, localNg: 256 });
  assert.equal(masked.result.GLCM_000_pairs, 1);
  assert.equal(masked.result.GLCM_045_pairs, 0);
  near(masked.result.LENT_mean, Math.log2(3));
  const uniform = run(Array(16).fill(1), 4, 4).result;
  for (const [key, value] of Object.entries({ FO_H_hist: 0, GLCM_ASM: 1, GLCM_CON: 0, GLCM_IDM: 1, GLCM_ENT: 0, GLCM_COR: 1, GLCM_COR_degenerate: 1 })) assert.equal(uniform[key], value);
  const base = run(sample, 4, 4, { ng: 256 }).result;
  const shifted = run(sample.map(g => g + 100), 4, 4, { ng: 256 }).result;
  for (const k of ["ASM", "CON", "IDM", "ENT", "COR"]) near(base["GLCM_" + k], shifted["GLCM_" + k]);
});

test("EI regression on four synthetic images with saved ROI geometry", () => {
  const code = fs.readFileSync(require.resolve("../app.js"), "utf8");
  const names = ["analyzeRoi", "boundsForRoi", "containsPixel", "pointInPolygon"];
  const functions = names.map(name => code.match(new RegExp("function " + name + "\\([^]*?\\n}"))[0]).join("\n");
  const fn = vm.runInNewContext(functions + "\nanalyzeRoi", { shouldIgnorePixel: () => false, summarizeBands: () => [] });
  const fixtures = [
    [sample, { type: "rect", x: 0, y: 0, w: 4, h: 4 }, 1.25],
    [Array(16).fill(87), { type: "circle", cx: 2, cy: 2, r: 2 }, 87],
    [Array.from({ length: 16 }, (_, i) => i), { type: "ellipse", x: 0, y: 0, w: 4, h: 4 }, 7.5],
    [Array.from({ length: 16 }, (_, i) => i), { type: "polygon", points: [{x: 0, y: 0}, {x: 2, y: 0}, {x: 2, y: 2}, {x: 0, y: 2}] }, 2.5],
  ];
  for (const [gray, roi, expected] of fixtures) assert.equal(fn(roi, { width: 4, height: 4, gray }).mean, expected);
});

test("optional local entropy map preserves the mask and numerical results", () => {
  const input = {
    pixels: Int16Array.from([0, -1, 255, 0]), width: 2, height: 2,
    options: { ng: 256, local: true, localNg: 32, window: 9 },
    summaryOnly: true,
  };
  const summary = analyze(input);
  assert.equal(summary.local, undefined);
  const mapped = analyze({ ...input, includeLocalMap: true });
  assert.deepEqual(mapped.result, summary.result);
  assert.ok(Number.isNaN(mapped.local[1]));
  for (const i of [0, 2, 3]) near(mapped.local[i], summary.result.LENT_mean);
});

test("TAI on synthetic stripes, isotropic pattern and uniform image", () => {
  const sine = (v, period) => Math.sin(2 * Math.PI * v / period);
  for (const [pattern, expected] of [
    [(_x, y) => 128 + 100 * sine(y, 6), 1],
    [(x, y) => 128 + 100 * sine(x + y, 8), 1],
    [(x, y) => 128 + 50 * sine(x, 8) + 50 * sine(y, 8), 0],
    [() => 128, null],
  ]) {
    const gray = Float64Array.from({ length: 64 ** 2 }, (_, i) => pattern(i % 64, Math.floor(i / 64)));
    const result = analyze({ pixels: new Int16Array(48 ** 2), width: 48, height: 48,
      options: { ng: 256, box: 9 }, tai: { gray, width: 64, height: 64, x: 4, y: 4, boxWidth: 16, boxHeight: 16 } }).result;
    if (expected === null) assert.equal(result.TAI_valid, 0);
    else near(result.TAI_mean, expected);
  }
});
