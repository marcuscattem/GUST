(() => {
  const bar = document.querySelector("#experimentalBar");
  const toggle = document.querySelector("#experimentalButton");
  const exportsPanel = document.querySelector("#experimentalExports");
  const resultsPanel = document.querySelector("#experimentalResultsPanel");
  const controls = document.querySelector("#experimentalControls");
  const status = document.querySelector("#experimentalStatus");
  const output = document.querySelector("#experimentalResults");
  const version = "experimental-1.0";
  const metadata = {
    plane: "Plano", manufacturer: "Fabricante", device: "Aparelho", transducer: "Transdutor",
    frequency: "Frequência (MHz)", gain: "Ganho (dB ou %)", depth: "Profundidade (cm)",
    dynamicRange: "Faixa dinâmica (dB)", tgc: "TGC", focus: "Foco", format: "Formato",
    muscle: "Músculo", side: "Lado", posture: "Posição do participante",
  };
  const select = (id, values) => `<select id="${id}">${values.map(item => {
    const [value, label] = Array.isArray(item) ? item : [item, item];
    return `<option value="${value}">${label}</option>`;
  }).join("")}</select>`;
  const field = (label, input) => `<label>${label} ${input}</label>`;
  const check = (id, label, enabled = false) => field(label, `<input type="checkbox" id="${id}" ${enabled ? "checked" : ""}>`);
  const number = (id, value, min, max, step = 1) => `<input id="${id}" type="number" value="${value}" min="${min}" max="${max}" step="${step}">`;
  const levels = [256, 128, 64, 32, 16, 8];
  const bases = [["2", "log₂ (bits)"], ["e", "ln (nats)"]];
  controls.innerHTML = `
    ${field("Predefinição", select("preset", [["haralick", "Haralick (4 direções)"], ["martinez", "Martínez-Payá 2017"], ["wilkinson", "Wilkinson 2021"], ["custom", "Personalizada"]]))}
    <p id="presetHelp"></p>
    ${field("Níveis de cinza (Ng)", select("ng", levels))}
    ${check("relative", "Quantização mín–máx da ROI (menor comparabilidade)")}
    <details><summary>1ª ordem</summary>
    ${check("first", "Calcular atributos do histograma", true)}
    ${check("sample", "DP amostral (N − 1)")}
    ${field("Entropia de Shannon do histograma", select("histBase", bases))}
    </details>
    <details><summary>GLCM</summary>
    ${check("glcm", "Calcular GLCM", true)}
    ${field("Distância (px)", number("distance", 1, 1, 10))}
    ${[0, 45, 90, 135].map(angle => check("direction" + angle, angle + "°", true)).join("")}
    ${check("symmetric", "Simétrica", true)}
    ${check("pooled", "Somar matrizes antes de normalizar")}
    ${check("perDirection", "Exportar atributos por direção")}
    ${check("extended", "Atributos estendidos de Haralick")}
    ${check("logHeat", "Mapa em escala logarítmica")}
    ${field("Entropia da GLCM", select("glcmBase", [...bases].reverse()))}
    <p>Com Y para baixo: 0° → direita, 45° → superior direita, 90° → cima e 135° → superior esquerda. A correlação de Haralick usa o produto dos desvios-padrão. Programa, quantização, direções e distância afetam as escalas. Os resultados não são diretamente comparáveis aos valores publicados nem ao plugin GLCM Texture do ImageJ.</p>
    </details>
    <details><summary>Entropia local</summary>
    ${check("local", "Calcular mapa e estatísticas")}
    ${field("Janela quadrada (px)", select("window", [9, 5, 7, 15]))}
    ${field("Níveis locais", select("localNg", [32, ...levels.filter(x => x !== 32)]))}
    ${field("Opacidade", '<input id="opacity" type="range" min="0" max="1" step="0.05" value="0.65">')}
    </details>
    <details><summary>Anisotropia</summary>
    ${check("anis", "Índice direcional da GLCM (A_CON), distinto do TAI")}
    ${check("tai", "Índice de anisotropia de textura (TAI)")}
    ${field("Caixa (mm²)", select("box", [9, 0.25, 1, 4, 16, 25, 36]))}
    ${check("gsi", "Índice de escala de cinza (GSI)")}
    <p>TAI disponível apenas em cortes longitudinais alinhados aos fascículos, com calibração informada. A grade começa na caixa envolvente da ROI. Caixas incompletas ou sem variação de gradiente são excluídas.</p>
    </details>
    <details><summary>Imagem ativa e ROIs</summary>
    ${Object.entries(metadata).map(([id, label]) => field(label, id === "plane" ?
      select("meta_" + id, [["", "Não informado"], ["longitudinal", "Longitudinal"], ["transversal", "Transversal"]]) :
      `<input type="text" id="meta_${id}">`)).join("")}
    <div id="experimentalRois"></div>
    ${field("Largura", number("fixedWidth", 50, 0.01, 100000, "any"))}
    ${field("Altura", number("fixedHeight", 50, 0.01, 100000, "any"))}
    ${field("Unidade", select("fixedUnit", ["px", "mm"]))}
    <button id="placeFixed" type="button">Posicionar ROI fixa na imagem</button>
    </details>
    <button type="button" id="runTexture" class="primary-button">Calcular ROI selecionada</button>
    <button type="button" id="runBatch">Calcular lote</button>
    <button type="button" id="copyTexture" disabled>Copiar tabela</button>
    <button type="button" id="csvTexture" disabled>Exportar CSV</button>
    <button type="button" id="jsonTexture" disabled>Exportar JSON</button>
    <button type="button" id="overlayTexture" disabled>Ver mapa sobre a imagem</button>
    <button type="button" id="clearTexture">Remover mapa da imagem</button>
    <details><summary>Como interpretar os resultados</summary>
    <p>A entropia de Shannon do histograma (FO_H_hist) usa as frequências dos níveis de cinza e ignora sua posição. A entropia da GLCM (GLCM_ENT) usa as frequências dos pares vizinhos. Em ambos os casos, a fórmula é −Σ p log(p) com a base escolhida.</p>
    <p>Na GLCM, ASM = Σ p², energia = √ASM, contraste = Σ (i−j)²p e IDM = Σ p/(1+(i−j)²). A correlação é a covariância dividida pelo produto dos desvios-padrão. Quando esse produto é zero, a correlação vale 1 e o campo COR_degenerate registra o caso. Referência metodológica: Haralick et al. (1973).</p>
    <p>O TAI usa 1 − λ₂/λ₁ por caixa, a partir da covariância dos gradientes suavizados, conforme o método descrito por Dubois et al. (2018). Os índices de textura descrevem padrões de intensidade na imagem.</p>
    </details>`;
  const el = id => controls.querySelector("#" + id);
  let rows = [], runInfo, map = null, overlay = null, placement = null, running = false;
  let batchScope = true;
  const hints = [
    "Configura estatísticas, ecovariação e entropia de Shannon do histograma.",
    "Configura análise de pares de pixels, predefinições, distância e direções.",
    "Calcula a entropia da vizinhança e permite mostrar o mapa sobre a imagem.",
    "Configura anisotropia direcional, TAI e índice de escala de cinza.",
    "Edita os metadados e nomes das ROIs ou posiciona um retângulo de tamanho fixo.",
    "Mostra as fórmulas e referências dos indicadores.",
  ];
  const groups = [...controls.querySelectorAll(":scope > details")];
  groups.forEach((group, index) => {
    const summary = group.querySelector("summary");
    const panel = document.createElement("div");
    panel.className = "experimental-options";
    while (summary.nextSibling) panel.append(summary.nextSibling);
    group.append(panel);
    const help = document.createElement("span");
    help.className = "experimental-help";
    help.tabIndex = 0;
    help.textContent = "?";
    const tip = document.createElement("span");
    tip.className = "experimental-tip";
    tip.textContent = hints[index];
    help.append(tip);
    summary.append(help);
    help.addEventListener("click", event => event.preventDefault());
    group.addEventListener("toggle", () => {
      if (!group.open) return;
      groups.forEach(other => { if (other !== group) other.open = false; });
      if (index === 4) refreshImageControls();
      const left = group.getBoundingClientRect().left;
      panel.style.left = Math.max(8, Math.min(left, window.innerWidth - panel.offsetWidth - 8)) + "px";
    });
  });
  const glcmOptions = groups[1].querySelector(".experimental-options");
  const presetNodes = [];
  while (controls.firstChild !== groups[0]) presetNodes.push(controls.removeChild(controls.firstChild));
  glcmOptions.prepend(...presetNodes);
  document.addEventListener("click", ({ target }) => {
    for (const group of groups) if (!group.contains(target)) group.open = false;
  });
  for (const id of ["csvTexture", "jsonTexture"]) {
    const button = el(id);
    button.disabled = false;
    exportsPanel.append(button);
  }
  for (const [id, hint] of Object.entries({
    runTexture: "Calcula as análises marcadas para a ROI selecionada.",
    runBatch: "Calcula as análises marcadas para todas as ROIs das imagens carregadas.",
    copyTexture: "Copia a última tabela calculada.",
    overlayTexture: "Sobrepõe o mapa de entropia local à imagem de origem.",
    clearTexture: "Retira a sobreposição de entropia local.",
    csvTexture: "Exporta as opções atuais com ponto e vírgula e o separador decimal do GUST.",
    jsonTexture: "Exporta as opções atuais, resultados e parâmetros em JSON.",
  })) {
    const button = document.getElementById(id);
    const help = document.createElement("span");
    help.className = "experimental-help action-help";
    help.tabIndex = 0;
    help.textContent = "?";
    const tip = document.createElement("span");
    tip.className = "experimental-tip";
    tip.textContent = hint;
    help.append(tip);
    button.after(help);
  }
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resizeViewer).observe(els.viewer.parentElement);
  }
  const value = id => el(id).value;
  const checked = id => el(id).checked;
  function options() {
    return {
      preset: value("preset"), ng: +value("ng"), relative: checked("relative"), first: checked("first"),
      sample: checked("sample"), histBase: value("histBase"), glcm: checked("glcm"), glcmBase: value("glcmBase"),
      distance: +value("distance"), directions: [0, 45, 90, 135].filter(angle => checked("direction" + angle)),
      symmetric: checked("symmetric"), pooled: checked("pooled"), perDirection: checked("perDirection"),
      extended: checked("extended"), local: checked("local"), window: +value("window"), localNg: +value("localNg"),
      anis: checked("anis"), tai: checked("tai"), box: +value("box"), gsi: checked("gsi"),
      localBase: "2", normalization: "probabilidade", percentile: "interpolação linear em (N−1)p",
    };
  }
  const help = {
    haralick: "Quatro direções. Use uma ROI definida pelo protocolo do estudo.",
    martinez: "ROI sugerida de 73 × 73 px (71 × 40 px no tibial anterior).",
    wilkinson: "ROI sugerida de 50 × 50 px. Com simetria, 180° e 270° duplicam 0° e 90°.",
    custom: "Parâmetros definidos pelo usuário.",
  };
  el("presetHelp").textContent = help.haralick;
  el("preset").onchange = () => {
    const preset = value("preset");
    el("presetHelp").textContent = help[preset];
    if (preset === "custom") return;
    el("ng").value = 256; el("distance").value = 1; el("glcmBase").value = "e";
    el("relative").checked = el("pooled").checked = false;
    el("symmetric").checked = true;
    for (const angle of [0, 45, 90, 135]) el("direction" + angle).checked = preset === "haralick" || angle % 90 === 0;
  };
  controls.addEventListener("change", ({ target }) => {
    if (/^(ng|distance|direction\d+|symmetric|pooled|glcmBase|relative)$/.test(target.id)) {
      el("preset").value = "custom"; el("presetHelp").textContent = help.custom;
    }
  });
  function acquisition(image) {
    return image.acquisition ||= { ...image.dicomMetadata?.acquisition,
      format: image.source === "dicom" ? "DICOM" : (image.name.match(/\.([a-z0-9]+)$/i)?.[1] || "").toUpperCase() };
  }
  function calibration(image) {
    return image.scaleSource && image.pixelSpacingMm > 0 ? {
      x: image.pixelSpacingXmm || image.pixelSpacingMm,
      y: image.pixelSpacingYmm || image.pixelSpacingMm,
    } : null;
  }
  function syncTai() {
    el("tai").disabled = !state.image || acquisition(state.image).plane !== "longitudinal" || !calibration(state.image);
    if (el("tai").disabled) el("tai").checked = false;
  }
  function refreshImageControls() {
    const image = state.image;
    for (const key of Object.keys(metadata)) {
      const input = el("meta_" + key);
      input.disabled = !image;
      input.value = image ? acquisition(image)[key] || "" : "";
      input.oninput = () => { acquisition(image)[key] = input.value; syncTai(); };
    }
    syncTai();
    const names = el("experimentalRois");
    names.replaceChildren();
    for (const roi of image?.rois || []) {
      const label = document.createElement("label"), input = document.createElement("input");
      label.append("Nome da ROI ", input);
      input.value = roi.label;
      input.onchange = () => { if (input.value.trim()) { pushUndo(); roi.label = input.value.trim(); updateUi(); draw(); } };
      names.append(label);
    }
    status.textContent = image ? (isLossy(image) ? "JPEG com perdas pode alterar a textura. Prefira DICOM sem perdas ou raster sem perdas." : "") : "Abra uma imagem e delimite uma ROI.";
  }
  function showStatus(message) {
    status.textContent = message;
    status.hidden = !message;
    resizeViewer();
  }
  toggle.onclick = () => {
    const enabled = bar.hidden;
    bar.hidden = exportsPanel.hidden = !enabled;
    toggle.setAttribute("aria-pressed", String(enabled));
    resultsPanel.hidden = !enabled || !rows.length;
    document.querySelector(".app-shell").classList.toggle("experimental-active", enabled);
    groups.forEach(group => { group.open = false; });
    placement = null;
    if (!enabled) overlay = null;
    if (enabled) refreshImageControls();
    status.hidden = !status.textContent;
    resizeViewer();
    fitImage();
    draw();
  };
  function isLossy(image) {
    return /\.jpe?g$/i.test(image.name) || image.dicomMetadata?.transferSyntax === "1.2.840.10008.1.2.4.50";
  }
  el("placeFixed").onclick = () => {
    const image = state.image;
    if (running) return;
    if (!image) { status.textContent = "Abra uma imagem."; return; }
    const scale = value("fixedUnit") === "mm" ? calibration(image) : { x: 1, y: 1 };
    if (!scale) { status.textContent = "Informe a calibração antes de usar milímetros."; return; }
    const w = +value("fixedWidth") / scale.x, h = +value("fixedHeight") / scale.y;
    if (!(w >= 2 && h >= 2 && w <= image.width && h <= image.height)) {
      status.textContent = "O tamanho deve caber na imagem e ter pelo menos 2 px em cada eixo."; return;
    }
    placement = { image, w, h };
    groups.forEach(group => { group.open = false; });
    showStatus("Toque ou clique na imagem para posicionar a ROI fixa.");
  };
  els.viewer.addEventListener("pointerdown", event => {
    if (!placement || event.isPrimary === false || event.button !== 0) return;
    const { image, w, h } = placement;
    placement = null;
    if (image !== state.image) return;
    event.stopImmediatePropagation();
    const point = screenToImage(pointerPoint(event));
    finishRoi(createRoi("rect", { x: clamp(point.x - w / 2, 0, image.width - w), y: clamp(point.y - h / 2, 0, image.height - h), w, h }));
    showStatus("ROI fixa posicionada.");
  }, true);
  window.addEventListener("keydown", event => { if (event.key === "Escape") placement = null; });

  function prepare(image, roi, o) {
    const b = boundsForRoi(roi, image.width, image.height);
    const width = b.x1 - b.x0 + 1, height = b.y1 - b.y0 + 1;
    const pixels = new Int16Array(width * height).fill(-1);
    let sx = 0, sy = 0, count = 0;
    for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
      const i = y * image.width + x;
      if (!containsPixel(roi, x + 0.5, y + 0.5) || shouldIgnorePixel(image, i)) continue;
      pixels[(y - b.y0) * width + x - b.x0] = image.gray[i];
      sx += x + 0.5; sy += y + 0.5; count++;
    }
    const meta = { ...acquisition(image) }, scale = calibration(image);
    const tai = o.tai && meta.plane === "longitudinal" && scale ? {
      gray: image.gray, width: image.width, height: image.height, x: b.x0, y: b.y0,
      boxWidth: Math.max(1, Math.round(Math.sqrt(o.box) / scale.x)),
      boxHeight: Math.max(1, Math.round(Math.sqrt(o.box) / scale.y)),
    } : null;
    const row = { image: image.name, image_id: image.id, roi: roi.label, roi_id: roi.id, shape: roi.type,
      center_x_px: count ? sx / count : null, center_y_px: count ? sy / count : null,
      bounds_width_px: width, bounds_height_px: height, scale_source: image.scaleSource,
      scale_x_mm: scale?.x, scale_y_mm: scale?.y, MORF_area_px2: count,
      MORF_area_cm2: scale ? count * scale.x * scale.y / 100 : null,
      TAI_status: o.tai ? tai ? "calculado" : "requer plano longitudinal e calibração" : "" };
    // Existing distance measurements are image-level, without an ROI link or a thickness designation.
    // TODO(Marcus): define how the user links a thickness measurement to an ROI.
    for (const key of Object.keys(metadata)) row["acq_" + key] = meta[key] || "";
    return { data: { pixels, width, height, options: o, tai }, row, b, geometry: Object.fromEntries(
      ["x", "y", "w", "h", "cx", "cy", "r", "points"].filter(key => key in roi).map(key => [key, clonePlain(roi[key])])) };
  }
  function compute(data) {
    if (location.protocol === "file:") return Promise.resolve().then(() => textureAnalysis(data));
    return new Promise((resolve, reject) => {
      const worker = new Worker("./texture-worker.js?v=1");
      worker.onmessage = ({ data: answer }) => { worker.terminate(); answer.error ? reject(new Error(answer.error)) : resolve(answer); };
      worker.onerror = event => { worker.terminate(); reject(new Error(event.message || "Falha no cálculo de textura.")); };
      worker.postMessage(data, [data.pixels.buffer]);
    });
  }
  async function run(batch) {
    if (running || bar.hidden) return false;
    batchScope = batch;
    status.hidden = false;
    const o = options();
    if ((o.glcm || o.anis) && (!o.directions.length || !Number.isInteger(o.distance) || o.distance < 1 || o.distance > 10)) {
      status.textContent = "Selecione uma direção e informe uma distância inteira de 1 a 10 px."; return;
    }
    const roi = selectedRoi();
    const jobs = batch ? allRois() : roi ? [{ image: state.image, roi }] : [];
    if (!jobs.length) { status.textContent = "Crie e selecione uma ROI antes de calcular."; return; }
    running = true;
    const inputs = [...controls.querySelectorAll("input, select")].filter(input => !input.disabled);
    inputs.forEach(input => { input.disabled = true; });
    rows = []; map = null;
    output.replaceChildren();
    for (const id of ["copyTexture", "overlayTexture"]) el(id).disabled = true;
    runInfo = { version, timestamp: new Date().toISOString(), options: o, decimalSeparator: state.decimalSeparator,
      filter: { ignoreColoredPixels: state.ignoreColoredPixels, tolerance: state.colorTolerance, ignoredColors: clonePlain(state.ignoredColors) } };
    const results = [], times = new Map();
    try {
      for (const { image, roi } of jobs) {
        status.textContent = `Calculando ${results.length + 1} de ${jobs.length}…`;
        const start = performance.now();
        const { data, row, b, geometry } = prepare(image, roi, o);
        const answer = await compute(data);
        const elapsed = performance.now() - start;
        times.set(image.id, (times.get(image.id) || 0) + elapsed);
        Object.assign(row, { ...answer.result, roi_analysis_ms: elapsed, roi_geometry: JSON.stringify(geometry) });
        if (data.tai && !row.TAI_valid) row.TAI_status = "sem caixas válidas";
        results.push(row);
        if (!batch || results.length === 1) {
          map = answer.local ? { image, b, width: data.width, height: data.height, values: answer.local, max: Math.log2(o.localNg) } : null;
          render(answer, o);
        }
      }
      rows = results;
      for (const row of rows) row.image_analysis_ms = times.get(row.image_id);
      table(rows);
      resultsPanel.hidden = bar.hidden;
      resultsPanel.open = !bar.hidden;
      const warnings = [];
      if (jobs.some(({ image }) => isLossy(image))) warnings.push("JPEG com perdas pode alterar a textura.");
      if ((o.glcm || o.anis) && rows.some(row => o.directions.some(angle => !row["GLCM_" + String(angle).padStart(3, "0") + "_pairs"]))) warnings.push("Há direções sem pares válidos.");
      if (rows.some(row => !row.FO_count)) warnings.push("Há ROIs sem pixels válidos.");
      if (o.tai && rows.some(row => !row.TAI_valid)) warnings.push("Há ROIs sem TAI disponível.");
      status.textContent = [`${rows.length} ROI(s) analisada(s).`, ...warnings].join(" ");
      el("copyTexture").disabled = false;
      el("overlayTexture").disabled = !map;
      return true;
    } catch (error) { status.textContent = error.message; }
    finally {
      inputs.forEach(input => { input.disabled = false; });
      running = false;
    }
  }
  el("runTexture").onclick = () => run(false);
  el("runBatch").onclick = () => run(true);
  const columns = items => [...new Set(items.flatMap(Object.keys))];
  const format = value => typeof value === "number" ? Number.isFinite(value) ?
    String(value).replace(".", runInfo.decimalSeparator) : "" : value ?? "";
  function table(items) {
    const table = document.createElement("table");
    for (const item of items) {
      const heading = table.insertRow(), title = document.createElement("th");
      title.colSpan = 2; title.textContent = item.image + " · " + item.roi; heading.append(title);
      for (const [key, val] of Object.entries(item)) {
        if (!/^(FO|GLCM|LENT|ANIS|TAI|MORF)_/.test(key)) continue;
        const row = table.insertRow();
        row.insertCell().textContent = key;
        row.insertCell().textContent = format(val) || "Indisponível";
      }
    }
    output.append(table);
  }
  function heat(v) { return [Math.round(255 * v), Math.round(215 * v ** 2), Math.round(170 * (1 - v))]; }
  function render(answer, o) {
    function chart(title, width, height) {
      const label = document.createElement("p"), canvas = document.createElement("canvas");
      label.textContent = title; canvas.width = width; canvas.height = height;
      output.append(label, canvas);
      return canvas.getContext("2d");
    }
    const description = o.first && answer.result.FO_count ? " · EI " + format(answer.result.FO_mean) +
      " · DP " + format(answer.result.FO_sd) + " · entropia de Shannon " + format(answer.result.FO_H_hist) +
      (o.histBase === "2" ? " bits" : " nats") : "";
    const histogram = chart("Histograma 0–255" + description, 512, 100);
    const max = Math.max(1, ...answer.histogram);
    histogram.fillStyle = "#12805c";
    answer.histogram.forEach((n, i) => histogram.fillRect(i * 2, 100 - 100 * n / max, 2, 100 * n / max));
    if (answer.matrix) {
      const context = chart("Mapa da GLCM somada para visualização · linhas i, colunas j", o.ng, o.ng);
      let peak = 1;
      for (const n of answer.matrix) peak = Math.max(peak, n);
      const logHeat = checked("logHeat");
      answer.matrix.forEach((n, i) => {
        const v = logHeat ? Math.log1p(n) / Math.log1p(peak) : n / peak;
        context.fillStyle = `rgb(${heat(v).join(",")})`;
        context.fillRect(i % o.ng, Math.floor(i / o.ng), 1, 1);
      });
    }
  }
  const encode = (value, separator) => {
    let displayed = String(format(value));
    if (typeof value === "string" && /^[\s]*[=+@-]/.test(displayed)) displayed = "'" + displayed;
    return displayed.includes(separator) || /["\r\n]/.test(displayed) ? '"' + displayed.replace(/"/g, '""') + '"' : displayed;
  };
  function delimited(separator) {
    const settings = Object.fromEntries(Object.entries(runInfo.options).map(([key, v]) => ["param_" + key, Array.isArray(v) ? v.join("/") : v]));
    const items = rows.map(row => ({ ...row, ...settings, version, timestamp: runInfo.timestamp,
      decimal_separator: runInfo.decimalSeparator, filter: JSON.stringify(runInfo.filter) }));
    const keys = columns(items);
    return [keys.join(separator), ...items.map(row => keys.map(key => encode(row[key], separator)).join(separator))].join("\r\n");
  }
  document.querySelector("#csvTexture").onclick = async () => {
    if (await run(batchScope)) downloadText("GUST_textura.csv", "\ufeff" + delimited(";"), "text/csv;charset=utf-8");
  };
  document.querySelector("#jsonTexture").onclick = async () => {
    if (await run(batchScope)) downloadText("GUST_textura.json", JSON.stringify({ ...runInfo, rows }, null, 2), "application/json");
  };
  el("copyTexture").onclick = async () => {
    try { await navigator.clipboard.writeText(delimited("\t")); status.textContent = "Tabela copiada."; }
    catch { status.textContent = "A área de transferência está indisponível. Use Exportar CSV."; }
  };
  el("overlayTexture").onclick = () => {
    const canvas = document.createElement("canvas");
    canvas.width = map.width; canvas.height = map.height;
    const context = canvas.getContext("2d"), data = context.createImageData(map.width, map.height);
    const opacity = +value("opacity");
    map.values.forEach((v, i) => {
      if (Number.isFinite(v)) data.data.set([...heat(v / map.max), Math.round(255 * opacity)], i * 4);
    });
    context.putImageData(data, 0, 0);
    overlay = { canvas, image: map.image, b: map.b, max: map.max };
    draw();
  };
  el("clearTexture").onclick = () => { overlay = null; draw(); };
  const originalDraw = draw;
  draw = function () {
    originalDraw();
    if (!overlay || overlay.image !== state.image) return;
    const { canvas, b, max } = overlay;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const p = imageToScreen({ x: b.x0, y: b.y0 });
    ctx.drawImage(canvas, p.x, p.y, canvas.width * state.view.scale, canvas.height * state.view.scale);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = `rgb(${heat(i / 119).join(",")})`;
      ctx.fillRect(10 + i, 10, 1, 8);
    }
    ctx.font = "12px sans-serif"; ctx.fillStyle = "white";
    ctx.fillText("0 – " + max.toFixed(1) + " bits · Entropia local", 10, 33);
    ctx.restore();
  };
})();
