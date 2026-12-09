const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");

test("CSV, XLSX and JSON include only the requested advanced ROI data", async () => {
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  const names = ["exportCsv", "roiCsvCell", "exportJson", "exportExcel", "buildAdvancedRows",
    "buildRoiRows", "patientIdForImage", "patientNameForImage", "roundForSheet", "formatExportNumber",
    "formatNumber", "buildXlsx", "sheetXml", "cellXml", "columnName", "xmlEscape", "zipFiles",
    "zipLocalHeader", "zipCentralHeader", "zipEndRecord", "dosDateTime", "crc32", "buildSummarySheet",
    "summaryNumber", "aggregateHistogramAnalysis", "aggregateAnalysis", "bandPixelCount", "bandsForMode",
    "summaryStylesXml", "histogramChartParts"];
  const code = names.map((name) => app.match(new RegExp("function " + name + "\\([^]*?\\n}"))[0]).join("\n");
  const histogram = Array(256).fill(0);
  histogram[6] = histogram[14] = 1;
  histogram[10] = 7;
  const roi = { id: "r1", label: "ROI 1", type: "rect", analysis: { hist: histogram, total: 9, mean: 10, sd: 2, median: 10, min: 6, max: 14 } };
  const image = { id: "i1", name: "Demo", source: "image", rois: [roi], measurements: [] };
  const files = {};
  const call = vm.runInNewContext(code + "\n({ exportCsv, exportJson, exportExcel })", {
    state: { images: [image], ignoredColors: [], decimalSeparator: ",", bandMode: 50 },
    els: Object.fromEntries(["Bands", "Rois", "Histogram", "Measurements"].map((name) => ["export" + name + "Option", { checked: name === "Rois" }])),
    allRois: () => [{ image, roi }], baseFileName: () => "Demo",
    allMeasurements: () => [{ image, measurement: { label: "Distância 1", type: "distance" } }],
    measurementDisplay: () => ({ value: 7.5, unit: "mm" }),
    measurementTypeLabel: () => "Distância",
    currentBandColor: (index) => ["#2C6EBC", "#2F9B70", "#DFBF4F", "#F08A42", "#D55A64"][index],
    colorToHex: () => "",
    downloadText: (name, content) => { files[name] = content; },
    downloadBlob: (name, blob) => { files[name] = blob; },
    Blob, TextEncoder,
  });
  const advanced = { columns: ["GLCM_CON", "TAI_mean"], parameters: { distance: 1 },
    values: new Map([[roi, { GLCM_CON: 1.25, TAI_mean: null }]]) };
  call.exportCsv(advanced);
  assert.match(files["Demo_rois.csv"], /GLCM_CON;TAI_mean\r\n/);
  assert.match(files["Demo_rois.csv"], /;i1;r1;1,25;$/);
  call.exportJson(advanced);
  const json = JSON.parse(files["Demo_ei.json"]);
  assert.deepEqual(json.images[0].rois[0].advanced, { GLCM_CON: 1.25, TAI_mean: null });
  assert.equal(json.advanced.distance, 1);
  call.exportExcel(advanced);
  const xlsx = await files["Demo_GUST.xlsx"].text();
  assert.match(xlsx, /GLCM_CON/);
  assert.match(xlsx, /<v>1\.25<\/v>/);
  assert.match(xlsx, /<sheet name="Resumo" sheetId="1" r:id="rId1"\/><sheet name="ROIs"/);
  assert.match(xlsx, /activeTab="0"/);
  assert.match(xlsx, /Medidas geométricas/);
  assert.match(xlsx, /<v>7\.5<\/v>/);
  assert.match(xlsx, /Resultados avançados por ROI/);
  assert.match(xlsx, /<c:f>'Resumo'!\$N\$2:\$N\$257<\/c:f>/);
  assert.match(xlsx, /<c:pt idx="10"><c:v>7<\/c:v><\/c:pt>/);
  assert.match(xlsx, /<c:pt idx="255"><c:v>255<\/c:v><\/c:pt>/);
  assert.match(xlsx, /srgbClr val="2C6EBC"/);
  assert.match(xlsx, /srgbClr val="D55A64"/);
  if (process.env.GUST_TEST_XLSX) {
    fs.writeFileSync(process.env.GUST_TEST_XLSX, Buffer.from(await files["Demo_GUST.xlsx"].arrayBuffer()));
  }
  call.exportCsv();
  assert.doesNotMatch(files["Demo_rois.csv"], /GLCM_CON/);
  call.exportJson();
  assert.equal(JSON.parse(files["Demo_ei.json"]).images[0].rois[0].advanced, undefined);
  call.exportExcel();
  assert.doesNotMatch(await files["Demo_GUST.xlsx"].text(), /GLCM_CON|Resultados avançados por ROI/);
});
