const { GoogleGenAI } = require("@google/genai");
const { runC } = require("./judge");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const PROMPT = (type, topic, level) => `
You are a C programming exam setter. Create ONE ${type} question.
Topic: ${topic}. Difficulty: ${level}. Student level: BCA first year.

Return ONLY valid JSON in this shape:
{
  "title": "short title",
  "statement": "full question text",
  "referenceCode": "complete correct C program",
  "inputs": ["stdin for test 1", "stdin for test 2"],
  "expectedOutputs": ["exact stdout for test 1", "exact stdout for test 2"],
  "marks": 5
}
Rules:
- DryRun: "statement" must contain the C code to trace, and the question is "What is the output?". referenceCode is that same code. inputs = [""].
- Programming: statement must clearly define input and output format. Give 5 inputs (2 simple, 3 edge cases). Program reads from stdin.
- expectedOutputs must have the same length as inputs.
- Standard C only.`;

async function generateQuestion(type, topic, level) {
  const res = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL,
    contents: PROMPT(type, topic, level),
    config: { responseMimeType: "application/json" },
  });
  const q = JSON.parse(res.text.replace(/```json|```/g, "").trim());

  const useJudge = process.env.VERIFY_WITH_JUDGE === "true";
  const tests = [];
  for (let i = 0; i < q.inputs.length; i++) {
    const input = q.inputs[i];
    if (useJudge) {
      const r = await runC(q.referenceCode, input);
      if (!r.ok) throw new Error(`Reference code fail: ${r.stderr}`);
      tests.push({ input, expected: r.stdout });
    } else {
      tests.push({ input, expected: String(q.expectedOutputs?.[i] ?? "").trim() });
    }
  }

  return {
    type,
    topic,
    level,
    title: q.title,
    statement: q.statement,
    referenceCode: q.referenceCode,
    tests,
    marks: q.marks || 5,
    status: "draft",
    verified: useJudge,
  };
}

module.exports = { generateQuestion };
