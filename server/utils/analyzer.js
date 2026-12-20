const { parse } = require("csv-parse/sync");
const ExcelJS = require("exceljs");

const SECTIONS = ["Written", "DryRun", "Programming"];
const THRESHOLD = 50;
const DEFAULT_MAX = { Written: 20, DryRun: 10, Programming: 20 };

const ADVICE = {
  Written:
    "Revise the concepts: data types, operators, loops, functions and pointers. Practice 10 MCQs daily.",
  DryRun:
    "Trace code line by line in your notebook and keep a variable table. Practice 5 output-based questions daily.",
  Programming:
    "Write 1-2 small programs on your own every day (patterns, arrays, strings, functions). Plan the logic first, then write the code.",
};

// Errors caused by the user's input (sent to the client with status 400)
const fail = (msg) => Object.assign(new Error(msg), { status: 400 });

// Maps different header spellings to one standard name
const ALIASES = {
  roll: ["roll", "rollno", "rollnumber", "rollnum"],
  name: ["name", "studentname", "student"],
  Written: ["written", "writtentest"],
  DryRun: ["dryrun"],
  Programming: ["programming", "program"],
};

function normalizeRows(rows) {
  return rows.map((r) => {
    const out = {};
    for (const [key, value] of Object.entries(r)) {
      const nk = String(key).toLowerCase().replace(/[^a-z0-9]/g, "");
      for (const [canon, list] of Object.entries(ALIASES)) {
        if (list.includes(nk) && !(canon in out)) out[canon] = value;
      }
    }
    return out;
  });
}

function parseMax(body = {}) {
  const max = {
    Written: Number(body.maxWritten) || DEFAULT_MAX.Written,
    DryRun: Number(body.maxDryRun) || DEFAULT_MAX.DryRun,
    Programming: Number(body.maxProgramming) || DEFAULT_MAX.Programming,
  };
  for (const s of SECTIONS) {
    if (max[s] <= 0) throw fail(`Max marks for ${s} must be greater than 0.`);
  }
  return max;
}

function parseCsvBuffer(buffer) {
  try {
    return parse(buffer.toString("utf8"), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
    });
  } catch (e) {
    throw fail("Could not read the CSV file. Please check the file format.");
  }
}

function cellValue(cell) {
  let v = cell.value;
  if (v === null || v === undefined) return "";
  if (typeof v === "object") {
    if ("result" in v) v = v.result; // formula cells
    else if (v.richText) v = v.richText.map((t) => t.text).join("");
    else if (v.text) v = v.text;
    else v = "";
  }
  return typeof v === "string" ? v.trim() : v;
}

async function parseExcelBuffer(buffer) {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buffer);
  } catch (e) {
    throw fail("Could not read the Excel file. Please upload a valid .xlsx file.");
  }

  const ws = wb.worksheets[0];
  if (!ws) throw fail("The Excel file has no sheets.");

  const headers = [];
  ws.getRow(1).eachCell({ includeEmpty: false }, (cell, col) => {
    headers[col] = String(cellValue(cell)).trim();
  });

  const rows = [];
  ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const obj = {};
    let hasData = false;
    headers.forEach((h, col) => {
      if (!h) return;
      const v = cellValue(row.getCell(col));
      obj[h] = v;
      if (v !== "") hasData = true;
    });
    if (hasData) rows.push(obj);
  });
  return rows;
}

async function parseUpload(file) {
  const name = (file.originalname || "").toLowerCase();
  if (name.endsWith(".xlsx")) return parseExcelBuffer(file.buffer);
  if (name.endsWith(".csv")) return parseCsvBuffer(file.buffer);
  throw fail("Only .xlsx or .csv files are allowed. If you have an old .xls file, use Save As .xlsx in Excel.");
}

function analyze(rawRows, max) {
  if (!rawRows.length) throw fail("The file is empty. No student data found.");

  const rows = normalizeRows(rawRows);

  const missing = ["roll", "name", ...SECTIONS].filter((c) => !(c in rows[0]));
  if (missing.length) {
    const labels = missing.map((c) => (c === "roll" ? "Roll No" : c === "name" ? "Name" : c));
    throw fail(
      `These columns are missing: ${labels.join(", ")}. Row 1 must contain the headers: Roll No, Name, Written, DryRun, Programming.`
    );
  }

  const pctTotals = Object.fromEntries(SECTIONS.map((s) => [s, 0]));
  const weakCounts = Object.fromEntries(SECTIONS.map((s) => [s, 0]));
  const seenRolls = new Map();

  const students = rows.map((r, idx) => {
    const line = idx + 2;
    const roll = String(r.roll ?? "").trim();
    const name = String(r.name ?? "").trim();

    if (!roll) throw fail(`Row ${line}: Roll No is empty.`);
    if (!name) throw fail(`Row ${line}: Name is empty.`);

    const key = roll.toLowerCase();
    if (seenRolls.has(key)) {
      throw fail(
        `Row ${line}: Roll No "${roll}" is duplicated (already used in Row ${seenRolls.get(key)}).`
      );
    }
    seenRolls.set(key, line);

    let total = 0;
    let maxTotal = 0;
    const marks = {};
    const weak = [];

    for (const s of SECTIONS) {
      const v = Number(r[s]);
      if (r[s] === "" || r[s] === undefined || Number.isNaN(v)) {
        throw fail(`Row ${line}: ${s} must be a number (found "${r[s] ?? ""}").`);
      }
      if (v < 0 || v > max[s]) {
        throw fail(`Row ${line}: ${s} marks must be between 0 and ${max[s]} (found ${v}).`);
      }

      const pct = (v / max[s]) * 100;
      marks[s] = { score: v, max: max[s], pct: Math.round(pct) };
      total += v;
      maxTotal += max[s];
      pctTotals[s] += pct;

      if (pct < THRESHOLD) {
        weak.push({ section: s, pct: Math.round(pct), advice: ADVICE[s] });
        weakCounts[s] += 1;
      }
    }

    weak.sort((a, b) => a.pct - b.pct);
    return {
      roll,
      name,
      marks,
      total,
      maxTotal,
      percent: Math.round((total / maxTotal) * 100),
      weak,
    };
  });

  const classAverages = SECTIONS.map((s) => ({
    section: s,
    avg: Math.round(pctTotals[s] / students.length),
    weakCount: weakCounts[s],
  }));
  const weakestSection = [...classAverages].sort((a, b) => a.avg - b.avg)[0];

  return { students, classAverages, weakestSection, threshold: THRESHOLD };
}

module.exports = { analyze, parseMax, parseCsvBuffer, parseUpload, SECTIONS };