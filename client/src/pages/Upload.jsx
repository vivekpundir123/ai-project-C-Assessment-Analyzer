import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

export default function Upload() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState("");
  const [batch, setBatch] = useState("");
  const [max, setMax] = useState({ Written: 20, DryRun: 10, Programming: 20 });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onFileChange = (e) => {
    const f = e.target.files[0];
    setError("");
    if (f && !/\.(xlsx|csv)$/i.test(f.name)) {
      setFile(null);
      e.target.value = "";
      return setError(
        "Only .xlsx or .csv files are allowed. If you have an old .xls file, use Save As .xlsx in Excel."
      );
    }
    setFile(f || null);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!file) return setError("Please select an Excel (.xlsx) or CSV file first.");
    setError("");
    setLoading(true);

    const fd = new FormData();
    fd.append("file", file);
    fd.append("title", title);
    fd.append("batch", batch);
    fd.append("maxWritten", max.Written);
    fd.append("maxDryRun", max.DryRun);
    fd.append("maxProgramming", max.Programming);

    try {
      const data = await api("/assessments", { method: "POST", body: fd, isForm: true });
      navigate(`/report/${data._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      style={{
        background: "#fff",
        padding: 20,
        borderRadius: 8,
        boxShadow: "0 1px 6px rgba(0,0,0,.15)",
        display: "grid",
        gap: 14,
      }}
    >
      <h2 style={{ margin: 0 }}>New Assessment Analysis</h2>
      <p style={{ margin: 0, color: "#555" }}>
        Upload an Excel (.xlsx) or CSV file. Row 1 of the first sheet must contain the headers:{" "}
        <code>Roll No, Name, Written, DryRun, Programming</code>
      </p>

      <input
        placeholder="Title (e.g. C Mid-Term)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <input
        placeholder="Batch (e.g. BCA Sem 1)"
        value={batch}
        onChange={(e) => setBatch(e.target.value)}
      />

      <div>
        <b>Max marks: </b>
        {Object.keys(max).map((s) => (
          <label key={s} style={{ marginRight: 12 }}>
            {s}{" "}
            <input
              type="number"
              min="1"
              value={max[s]}
              style={{ width: 55 }}
              onChange={(e) => setMax({ ...max, [s]: e.target.value })}
            />
          </label>
        ))}
      </div>

      <input type="file" accept=".xlsx,.csv" onChange={onFileChange} />

      <button type="submit" disabled={loading}>
        {loading ? "Analyzing..." : "Analyze and Save"}
      </button>
      {error && <p style={{ color: "#c62828", margin: 0 }}>{error}</p>}
    </form>
  );
}