/* All reductions use a fixed traversal order. Mask entries are gray values or -1. */
function textureAnalysis({ pixels, width, height, options: o, tai, summaryOnly = false, includeLocalMap = false }) {
  const raw = new Float64Array(256);
  let n = 0, sum = 0;
  for (const g of pixels) if (g >= 0) { raw[g]++; n++; sum += g; }
  const result = { FO_count: n };
  if (!n) return summaryOnly ? { result } : { result, histogram: raw };
  const mean = sum / n;
  const min = raw.findIndex(Boolean);
  let max = 255;
  while (!raw[max]) max--;
  const q = g => o.identity ? g : o.relative ? Math.min(o.ng - 1, Math.floor((g - min) * o.ng / (max - min + 1))) : Math.floor(g * o.ng / 256);
  const hist = new Float64Array(o.ng);
  let m2 = 0, m3 = 0, m4 = 0;
  for (let g = min; g <= max; g++) {
    const d = g - mean;
    m2 += raw[g] * d ** 2; m3 += raw[g] * d ** 3; m4 += raw[g] * d ** 4;
    hist[q(g)] += raw[g];
  }
  const log = base => base === "2" ? Math.log2 : Math.log;
  const entropy = (counts, total, fn) => counts.reduce((s, c) => c ? s - c / total * fn(c / total) : s, 0);
  const stats = values => {
    values.sort();
    const count = values.length;
    if (!count) return {};
    const avg = values.reduce((s, v) => s + v, 0) / count;
    const out = { mean: avg, sd: Math.sqrt(values.reduce((s, v) => s + (v - avg) ** 2, 0) / count) };
    for (const p of [10, 25, 50, 75, 90]) {
      const r = (count - 1) * p / 100;
      out["p" + p] = values[Math.floor(r)] + (values[Math.ceil(r)] - values[Math.floor(r)]) * (r % 1);
    }
    return out;
  };
  const sd = Math.sqrt(m2 / (n - Number(Boolean(o.sample))));
  const pop = Math.sqrt(m2 / n);
  if (o.first) {
    const values = new Float64Array(n);
    let at = 0;
    for (let g = min; g <= max; g++) { values.fill(g, at, at + raw[g]); at += raw[g]; }
    const h = entropy(hist, n, log(o.histBase));
    Object.assign(result, { FO_mean: mean, FO_sd: sd, FO_EV_pct: mean ? 100 * sd / mean : null,
      FO_skewness: pop ? m3 / n / pop ** 3 : null, FO_excess_kurtosis: pop ? m4 / n / pop ** 4 - 3 : null,
      FO_min: min, FO_max: max, FO_H_hist: h, FO_H_normalized: h / log(o.histBase)(o.ng),
      FO_uniformity: hist.reduce((s, c) => s + (c / n) ** 2, 0) });
    for (const [key, value] of Object.entries(stats(values))) if (key.startsWith("p")) result["FO_" + key] = value;
  }
  let matrix = null;
  const ng = o.ng;
  function features(counts) {
    const total = counts.reduce((s, v) => s + v, 0);
    if (!total) return null;
    let mx = 0, my = 0;
    const px = new Float64Array(ng), py = new Float64Array(ng);
    const plus = new Float64Array(2 * ng - 1), minus = new Float64Array(ng);
    const f = { ASM: 0, CON: 0, IDM: 0, ENT: entropy(counts, total, log(o.glcmBase)) };
    if (o.extended) Object.assign(f, { Dissimilarity: 0, HomogeneityAbs: 0, MaxProbability: 0, ClusterShade: 0, ClusterProminence: 0 });
    for (let i = 0; i < ng; i++) for (let j = 0; j < ng; j++) {
      const p = counts[i * ng + j] / total;
      px[i] += p; py[j] += p;
    }
    for (let i = 0; i < ng; i++) { mx += i * px[i]; my += i * py[i]; }
    let vx = 0, vy = 0, cov = 0;
    for (let i = 0; i < ng; i++) for (let j = 0; j < ng; j++) {
      const p = counts[i * ng + j] / total;
      if (!p) continue;
      const d = Math.abs(i - j), c = i + j - mx - my;
      f.ASM += p * p; f.CON += d * d * p; f.IDM += p / (1 + d * d);
      vx += (i - mx) ** 2 * p; vy += (j - my) ** 2 * p; cov += (i - mx) * (j - my) * p;
      if (o.extended) {
        plus[i + j] += p; minus[d] += p;
        f.Dissimilarity += d * p; f.HomogeneityAbs += p / (1 + d);
        f.MaxProbability = Math.max(f.MaxProbability, p);
        f.ClusterShade += c ** 3 * p; f.ClusterProminence += c ** 4 * p;
      }
    }
    const degenerate = px.filter(Boolean).length === 1 || py.filter(Boolean).length === 1;
    f.COR = degenerate ? 1 : Math.max(-1, Math.min(1, cov / Math.sqrt(vx * vy)));
    f.COR_degenerate = Number(degenerate);
    f.Energy = Math.sqrt(f.ASM);
    if (o.extended) {
      for (const [label, distribution] of [["Sum", plus], ["Difference", minus]]) {
        const avg = distribution.reduce((s, p, k) => s + p * k, 0);
        f[label + "Mean"] = avg;
        f[label + "Variance"] = distribution.reduce((s, p, k) => s + p * (k - avg) ** 2, 0);
        f[label + "Entropy"] = entropy(distribution, 1, Math.log);
      }
      const hx = entropy(px, 1, Math.log), hy = entropy(py, 1, Math.log);
      const mutual = Math.max(0, hx + hy - entropy(counts, total, Math.log));
      f.Variance = vx;
      f.IMC1 = Math.max(hx, hy) > 0 ? -mutual / Math.max(hx, hy) : null;
      f.IMC2 = Math.sqrt(-Math.expm1(-2 * mutual));
    }
    return f;
  }
  if (o.glcm || o.anis) {
    matrix = new Float64Array(ng * ng);
    const offsets = { 0: [1, 0], 45: [1, -1], 90: [0, -1], 135: [-1, -1] };
    const quantized = Int16Array.from(pixels, g => g < 0 ? -1 : q(g));
    const directions = [];
    for (const angle of o.directions) {
      const [dx, dy] = offsets[angle].map(v => v * o.distance);
      const counts = new Float64Array(ng * ng);
      let pairs = 0;
      for (let y = Math.max(0, -dy); y < Math.min(height, height - dy); y++) {
        for (let x = Math.max(0, -dx); x < Math.min(width, width - dx); x++) {
          const a = quantized[y * width + x], b = quantized[(y + dy) * width + x + dx];
          if (a < 0 || b < 0) continue;
          counts[a * ng + b]++;
          if (o.symmetric) counts[b * ng + a]++;
          pairs++;
        }
      }
      counts.forEach((v, index) => { matrix[index] += v; });
      const f = features(counts);
      const prefix = "GLCM_" + String(angle).padStart(3, "0") + "_";
      result[prefix + "pairs"] = pairs;
      if (!f) continue;
      directions.push(f);
      if (o.perDirection && o.glcm) for (const [k, v] of Object.entries(f)) result[prefix + k] = v;
    }
    if (o.glcm && directions.length) {
      const pooled = o.pooled ? features(matrix) : null;
      for (const k of Object.keys(directions[0])) {
        const valid = directions.map(f => f[k]).filter(Number.isFinite);
        result["GLCM_" + k] = pooled ? pooled[k] : valid.length ? valid.reduce((s, v) => s + v, 0) / valid.length : null;
      }
    }
    if (o.anis) {
      const contrasts = directions.map(f => f.CON);
      const hi = Math.max(...contrasts), lo = Math.min(...contrasts);
      result.ANIS_CON = contrasts.length < 2 ? null : hi + lo ? (hi - lo) / (hi + lo) : 0;
    }
  }
  let local = null;
  if (o.local) {
    if (!summaryOnly || includeLocalMap) local = new Float32Array(pixels.length).fill(NaN);
    const radius = (o.window - 1) / 2;
    const counts = new Float64Array(o.localNg), values = new Float64Array(n);
    let at = 0;
    for (let y = 0; y < height; y++) {
      counts.fill(0);
      let total = 0;
      const column = (x, sign) => {
        if (x < 0 || x >= width) return;
        for (let yy = Math.max(0, y - radius); yy <= Math.min(height - 1, y + radius); yy++) {
          const g = pixels[yy * width + x];
          if (g >= 0) { counts[Math.floor(g * o.localNg / 256)] += sign; total += sign; }
        }
      };
      for (let x = 0; x <= radius; x++) column(x, 1);
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        if (pixels[i] >= 0) {
          const h = entropy(counts, total, Math.log2);
          if (local) local[i] = h;
          values[at++] = h;
        }
        column(x - radius, -1); column(x + radius + 1, 1);
      }
    }
    for (const [k, v] of Object.entries(stats(values))) result["LENT_" + k] = v;
  }
  if (o.gsi) result.TAI_GSI = 1 - mean / 255;
  if (tai) {
    const kernel = Array.from({ length: 5 }, (_, i) => Math.exp(-((i - 2) ** 2) / 2));
    const norm = kernel.reduce((a, b) => a + b);
    const smooth = new Float64Array((width + 2) * (height + 2));
    const stride = width + 2;
    const clamp = (v, limit) => Math.max(0, Math.min(limit - 1, v));
    for (let y = -1; y <= height; y++) for (let x = -1; x <= width; x++) {
      const cx = clamp(tai.x + x, tai.width), cy = clamp(tai.y + y, tai.height);
      let total = 0;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
        total += kernel[a + 2] * kernel[b + 2] * tai.gray[clamp(cy + a, tai.height) * tai.width + clamp(cx + b, tai.width)];
      }
      smooth[(y + 1) * stride + x + 1] = total / norm ** 2;
    }
    const bw = tai.boxWidth, bh = tai.boxHeight;
    const gx = new Float64Array(width * height), gy = new Float64Array(width * height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = y * stride + x, p = y * width + x;
      gx[p] = (smooth[i + 2] - smooth[i] + 2 * (smooth[i + stride + 2] - smooth[i + stride]) + smooth[i + 2 * stride + 2] - smooth[i + 2 * stride]) / 4;
      gy[p] = (smooth[i + 2 * stride] - smooth[i] + 2 * (smooth[i + 2 * stride + 1] - smooth[i + 1]) + smooth[i + 2 * stride + 2] - smooth[i + 2]) / 4;
    }
    const scores = [];
    let excluded = 0;
    for (let y = 0; y < height; y += bh) for (let x = 0; x < width; x += bw) {
      if (x + bw > width || y + bh > height) { excluded++; continue; }
      let sx = 0, sy = 0, count = 0;
      for (let a = y; a < y + bh; a++) for (let b = x; b < x + bw; b++) {
        const p = a * width + b;
        if (pixels[p] >= 0) { count++; sx += gx[p]; sy += gy[p]; }
      }
      if (count !== bw * bh) { excluded++; continue; }
      let xx = 0, yy = 0, xy = 0;
      for (let a = y; a < y + bh; a++) for (let b = x; b < x + bw; b++) {
        const p = a * width + b, u = gx[p] - sx / count, v = gy[p] - sy / count;
        xx += u * u; yy += v * v; xy += u * v;
      }
      const mid = (xx + yy) / 2, delta = Math.hypot((xx - yy) / 2, xy);
      if (mid + delta > 0) scores.push(Math.min(1, 2 * delta / (mid + delta)));
      else excluded++;
    }
    Object.assign(result, { TAI_box_mm2: o.box, TAI_box_width_px: bw, TAI_box_height_px: bh,
      TAI_valid: scores.length, TAI_excluded: excluded });
    for (const [k, v] of Object.entries(stats(Float64Array.from(scores)))) result["TAI_" + k] = v;
  }
  return summaryOnly ? { result, ...(includeLocalMap ? { local } : {}) } : { result, histogram: raw, matrix, local };
}

if (typeof self !== "undefined" && typeof document === "undefined") self.onmessage = ({ data }) => {
  try { self.postMessage(textureAnalysis(data)); }
  catch (error) { self.postMessage({ error: error.message }); }
};
if (typeof module !== "undefined") module.exports = textureAnalysis;
