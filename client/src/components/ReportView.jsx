export const SECTIONS = ["Written", "DryRun", "Programming"];

const barColor = (pct) => (pct < 50 ? "#e53935" : pct < 75 ? "#fb8c00" : "#43a047");

export default function ReportView({ data }) {
  return (
    <>
      <h2>Class Analysis</h2>
      {data.classAverages.map((c) => (
        <div key={c.section} style={{ marginBottom: 10 }}>
          <div>
            {c.section}: <b>{c.avg}%</b> (weak students: {c.weakCount})
          </div>
          <div style={{ background: "#ddd", height: 14, borderRadius: 7 }}>
            <div style={{ width: `${c.avg}%`, height: "100%", background: barColor(c.avg), borderRadius: 7 }} />
          </div>
        </div>
      ))}
      <p style={{ background: "#fff3e0", padding: 10, borderRadius: 6 }}>
        Re-teach priority: <b>{data.weakestSection.section}</b> (class avg {data.weakestSection.avg}%)
      </p>

      <h2>Student Report</h2>
      <div style={{ overflowX: "auto" }}>
        <table border="1" cellPadding="8" style={{ borderCollapse: "collapse", width: "100%", background: "#fff" }}>
          <thead style={{ background: "#eee" }}>
            <tr>
              <th>Roll No</th>
              <th>Name</th>
              {SECTIONS.map((s) => <th key={s}>{s}</th>)}
              <th>Total</th>
              <th>Weak areas and tips</th>
            </tr>
          </thead>
          <tbody>
            {data.students.map((st, i) => (
              <tr key={st.roll ?? i}>
                <td>{st.roll ?? "-"}</td>
                <td>{st.name}</td>
                {SECTIONS.map((s) => (
                  <td key={s} style={{ color: st.marks[s].pct < 50 ? "#c62828" : "inherit" }}>
                    {st.marks[s].score}/{st.marks[s].max}
                  </td>
                ))}
                <td>{st.total}/{st.maxTotal} ({st.percent}%)</td>
                <td>
                  {st.weak.length === 0
                    ? "Good performance"
                    : st.weak.map((w) => (
                        <div key={w.section} style={{ marginBottom: 6 }}>
                          <b style={{ color: "#c62828" }}>{w.section} ({w.pct}%)</b>: {w.advice}
                        </div>
                      ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}