(() => {
  const mode = document.querySelector("#advancedMode");
  const tools = document.querySelector("#advancedTools");
  const glcm = document.querySelector("#advancedGlcm");
  const entropy = document.querySelector("#advancedEntropy");
  const anisotropy = document.querySelector("#advancedAnisotropy");
  const mapSwitch = document.querySelector("#advancedMap");
  const planeField = document.querySelector("#advancedPlaneField");
  const plane = document.querySelector("#advancedPlane");
  const results = document.querySelector("#advancedResults");
  const cache = new WeakMap();
  const glcmMetrics = [
    ["GLCM_CON", "advancedContrast"], ["GLCM_COR", "advancedCorrelation"],
    ["GLCM_IDM", "advancedHomogeneity"], ["GLCM_ENT", "advancedGlcmEntropy"],
    ["GLCM_Energy", "advancedEnergy"],
  ];
  const localMetrics = [["LENT_mean", "advancedLocalMean"], ["LENT_sd", "advancedLocalSd"]];
  const defaults = {
    ng: 256, glcmBase: "e", distance: 1, directions: [0, 45, 90, 135],
    symmetric: true, pooled: false, window: 9, localNg: 32, box: 9,
  };
  let pending = false;
  let timer;
  let overlay = null;

  function options() {
    return { ...defaults, glcm: mode.checked && glcm.checked, local: mode.checked && (entropy.checked || mapSwitch.checked),
      anis: mode.checked && anisotropy.checked };
  }

  function enabled(settings) {
    return settings.glcm || settings.local || settings.anis;
  }

  function imagePlane(image) {
    return image.acquisition?.plane || "";
  }

  function taiSetup(image, settings) {
    if (!settings.anis || imagePlane(image) !== "longitudinal" || !image.scaleSource || !(image.pixelSpacingMm > 0)) {
      return null;
    }
    const manual = image.scaleSource === "manual";
    const x = (!manual && image.pixelSpacingXmm) || image.pixelSpacingMm;
    const y = (!manual && image.pixelSpacingYmm) || image.pixelSpacingMm;
    return {
      boxWidth: Math.max(1, Math.round(Math.sqrt(settings.box) / x)),
      boxHeight: Math.max(1, Math.round(Math.sqrt(settings.box) / y)),
    };
  }

  function cacheKey(image, settings) {
    return JSON.stringify([settings.glcm, settings.local, settings.anis, taiSetup(image, settings)]);
  }

  function lookup(image, roi, settings) {
    const current = cache.get(roi);
    return current?.analysis === roi.analysis && current?.key === cacheKey(image, settings) ? current : null;
  }

  function inputFor(image, roi, settings, includeLocalMap) {
    const { x0, y0, x1, y1 } = boundsForRoi(roi, image.width, image.height);
    const width = x1 - x0 + 1, height = y1 - y0 + 1;
    const pixels = new Int16Array(width * height).fill(-1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * image.width + x;
        if (containsPixel(roi, x + 0.5, y + 0.5) && !shouldIgnorePixel(image, i)) {
          pixels[(y - y0) * width + x - x0] = image.gray[i];
        }
      }
    }
    const box = taiSetup(image, settings);
    const tai = box ? { ...box, gray: image.gray, width: image.width, height: image.height, x: x0, y: y0 } : null;
    return { pixels, width, height, options: settings, tai, summaryOnly: true, includeLocalMap };
  }

  function compute(data) {
    if (location.protocol === "file:" || typeof Worker === "undefined") {
      return Promise.resolve().then(() => textureAnalysis(data));
    }
    return new Promise((resolve, reject) => {
      const worker = new Worker("./texture-worker.js?v=mapa-avancado-1");
      worker.onmessage = ({ data: answer }) => {
        worker.terminate();
        if (answer.error) reject(new Error(answer.error));
        else resolve(answer);
      };
      worker.onerror = (event) => {
        worker.terminate();
        reject(new Error(event.message || "Texture worker failed"));
      };
      worker.postMessage(data, [data.pixels.buffer]);
    });
  }

  function wantsMap(image, roi) {
    return mode.checked && mapSwitch.checked && image === state.image && roi === selectedRoi();
  }

  function makeOverlay(image, roi, entry, input, local) {
    const canvas = document.createElement("canvas");
    canvas.width = input.width;
    canvas.height = input.height;
    const context = canvas.getContext("2d");
    const pixels = context.createImageData(input.width, input.height);
    const max = Math.log2(input.options.localNg);
    for (let i = 0; i < local.length; i++) {
      if (!Number.isFinite(local[i])) continue;
      const v = Math.min(1, Math.max(0, local[i] / max));
      pixels.data[i * 4] = Math.round(255 * v);
      pixels.data[i * 4 + 1] = Math.round(215 * v ** 2);
      pixels.data[i * 4 + 2] = Math.round(170 * (1 - v));
      pixels.data[i * 4 + 3] = 165;
    }
    context.putImageData(pixels, 0, 0);
    const { x0, y0 } = boundsForRoi(roi, image.width, image.height);
    overlay = { roi, entry, canvas, x0, y0 };
    draw();
  }

  drawAdvancedOverlay = () => {
    if (!overlay || state.editing || !wantsMap(state.image, overlay.roi)) return;
    if (lookup(state.image, overlay.roi, options()) !== overlay.entry) return;
    ctx.drawImage(overlay.canvas, overlay.x0, overlay.y0);
  };

  function calculate(image, roi, settings, requestMap = false) {
    const previous = lookup(image, roi, settings);
    if (previous && !previous.error && (!requestMap || overlay?.entry === previous ||
      (previous.requestMap && !previous.values) || previous.emptyMap)) return previous.promise;
    const entry = { analysis: roi.analysis, key: cacheKey(image, settings), requestMap };
    cache.set(roi, entry);
    entry.promise = Promise.resolve().then(async () => {
      const input = inputFor(image, roi, settings, requestMap);
      const { result, local } = await compute(input);
      entry.values = result;
      entry.emptyMap = requestMap && !local;
      if (local && wantsMap(image, roi) && lookup(image, roi, options()) === entry) {
        makeOverlay(image, roi, entry, input, local);
      }
      return result;
    }).catch((error) => {
      entry.error = error;
      throw error;
    });
    return entry.promise;
  }

  function addResult(label, value, hint) {
    const line = document.createElement("div");
    const term = document.createElement("dt");
    const body = document.createElement("dd");
    term.textContent = label;
    body.textContent = value;
    if (hint) { line.title = hint; body.setAttribute("aria-label", hint); }
    line.append(term, body);
    results.append(line);
  }

  function render(settings) {
    const roi = selectedRoi();
    results.hidden = !roi || !enabled(settings);
    results.replaceChildren();
    if (results.hidden) return;
    const entry = lookup(state.image, roi, settings);
    if (!entry?.values) {
      addResult(t("advanced"), entry?.error ? "—" : t("calculatingAdvanced"), entry?.error ? t("advancedError") : "");
      return;
    }
    const metrics = [
      ...(settings.glcm ? glcmMetrics : []),
      ...(entropy.checked ? localMetrics : []),
      ...(settings.anis ? [["ANIS_CON", "anisotropy"], ["TAI_mean", "TAI"]] : []),
    ];
    for (const [key, label] of metrics) {
      const value = entry.values[key];
      const hint = key === "TAI_mean" && !taiSetup(state.image, settings) ? t("advancedTaiHint") : "";
      addResult(label === "TAI" ? label : t(label), Number.isFinite(value) ? formatNumber(value, 4) : "—", hint);
    }
  }

  function schedule() {
    clearTimeout(timer);
    const settings = options();
    if (pending || !state.image || state.editing || !enabled(settings)) return;
    const image = state.image;
    const selected = selectedRoi();
    const candidates = selected ? [selected, ...image.rois.filter((roi) => roi !== selected)] : image.rois;
    const next = candidates.find((roi) => {
      const entry = lookup(image, roi, settings);
      return !entry || (wantsMap(image, roi) && entry.values && !entry.error && !entry.emptyMap && overlay?.entry !== entry);
    });
    if (!next) return;
    timer = setTimeout(async () => {
      pending = true;
      try { await calculate(image, next, settings, wantsMap(image, next)); }
      catch (error) { console.error(error); }
      finally {
        pending = false;
        render(options());
        schedule();
      }
    }, 80);
  }

  updateAdvancedUi = () => {
    const settings = options();
    tools.hidden = !mode.checked;
    tools.parentElement.classList.toggle("with-advanced-tools", mode.checked);
    if (overlay && !wantsMap(state.image, overlay.roi)) {
      overlay = null;
      draw();
    }
    planeField.hidden = !settings.anis || !state.image;
    plane.value = state.image ? imagePlane(state.image) : "";
    els.exportAdvancedOption.disabled = !enabled(settings) || !allRois().length;
    render(settings);
    schedule();
  };

  for (const control of [mode, glcm, entropy, anisotropy, mapSwitch]) {
    control.addEventListener("change", () => {
      updateAdvancedUi();
      updateExportButtons();
      resizeViewer();
    });
  }
  plane.addEventListener("change", () => {
    if (!state.image) return;
    (state.image.acquisition ||= {}).plane = plane.value;
    updateAdvancedUi();
  });

  collectAdvancedExport = async () => {
    const settings = options();
    const items = allRois();
    if (!items.length || !enabled(settings)) return null;
    const keys = items.map(({ image, roi }) => [roi.analysis, cacheKey(image, settings), imagePlane(image)]);
    const values = new Map();
    const columns = [
      ...(settings.glcm ? ["GLCM_ASM", ...glcmMetrics.map(([key]) => key), "GLCM_COR_degenerate",
        ...settings.directions.map((angle) => "GLCM_" + String(angle).padStart(3, "0") + "_pairs")] : []),
      ...(settings.local ? ["LENT_mean", "LENT_sd", "LENT_p10", "LENT_p25", "LENT_p50", "LENT_p75", "LENT_p90"] : []),
      ...(settings.anis ? ["ANIS_CON", "acq_plane", "TAI_mean", "TAI_sd", "TAI_p50", "TAI_valid", "TAI_excluded",
        "TAI_box_mm2", "TAI_box_width_px", "TAI_box_height_px"] : []),
    ];
    const stillCurrent = () => {
      const current = allRois();
      const active = options();
      return current.length === items.length && active.glcm === settings.glcm
        && active.local === settings.local && active.anis === settings.anis
        && current.every(({ image, roi }, index) => image === items[index].image && roi === items[index].roi
          && roi.analysis === keys[index][0] && cacheKey(image, active) === keys[index][1]
          && imagePlane(image) === keys[index][2]);
    };
    for (const { image, roi } of items) {
      if (!stillCurrent()) return null;
      const measured = await calculate(image, roi, settings);
      values.set(roi, Object.fromEntries(columns.map((key) => [
        key, key === "acq_plane" ? imagePlane(image) || null : Number.isFinite(measured[key]) ? measured[key] : null,
      ])));
    }
    if (!stillCurrent()) return null;
    return { values, columns, parameters: { version: "20261209", ...settings } };
  };
  updateAdvancedUi();
  updateExportButtons();
})();
