const axios = require("axios");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// language_id 50 = C (GCC)
async function runC(code, stdin = "") {
  const headers = {};
  if (process.env.JUDGE0_KEY) {
    headers["X-RapidAPI-Key"] = process.env.JUDGE0_KEY;
    headers["X-RapidAPI-Host"] = process.env.JUDGE0_HOST;
  }
  const base = process.env.JUDGE0_URL;
  const q = "base64_encoded=false";

  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { data: sub } = await axios.post(
        `${base}/submissions?${q}`,
        { source_code: code, language_id: 50, stdin, cpu_time_limit: 2 },
        { headers, timeout: 15000 }
      );
      for (let i = 0; i < 8; i++) {
        await sleep(1500);
        const { data } = await axios.get(`${base}/submissions/${sub.token}?${q}`, {
          headers,
          timeout: 15000,
        });
        if (data.status?.id >= 3) {
          return {
            stdout: (data.stdout || "").trim(),
            stderr: data.stderr || data.compile_output || "",
            ok: data.status.id === 3, // 3 = Accepted
          };
        }
      }
    } catch (e) {
      lastErr = e;
      await sleep(2000 * attempt);
    }
  }
  throw new Error(`Judge0 unavailable: ${lastErr?.message || "timeout"}`);
}

module.exports = { runC };