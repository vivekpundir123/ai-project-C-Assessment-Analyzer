export const SECTIONS = ["Written", "DryRun", "Programming"];

const barColor = (pct) => (pct < 50 ? "#e53935" : pct < 75 ? "#fb8c00" : "#43a047");

export default function ReportView({ data }) {
  return (
    <>
      <h2>Class Analysis</h2>
      {data.classAverages.map((c) => (
        <div key={c.section} className="bar-item">
          <div>
            {c.section}: <b>{c.avg}%</b> (weak students: {c.weakCount})
          </div>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ width: `${c.avg}%`, background: barColor(c.avg) }}
            />
          </div>
        </div>
      ))}
      <p className="priority-box">
        Re-teach priority: <b>{data.weakestSection.section}</b> (class avg {data.weakestSection.avg}%)
      </p>

      <h2>Student Report</h2>
      <div className="table-wrap">
        <table className="report-table">
          <thead>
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
                <td data-label="Roll No">{st.roll ?? "-"}</td>
                <td data-label="Name">{st.name}</td>
                {SECTIONS.map((s) => (
                  <td
                    key={s}
                    data-label={s}
                    className={st.marks[s].pct < 50 ? "low" : ""}
                  >
                    {st.marks[s].score}/{st.marks[s].max}
                  </td>
                ))}
                <td data-label="Total">
                  {st.total}/{st.maxTotal} ({st.percent}%)
                </td>
                <td data-label="Weak areas and tips" className="weak-cell">
                  {st.weak.length === 0
                    ? "Good performance"
                    : st.weak.map((w) => (
                        <div key={w.section} className="weak-item">
                          <b className="low">{w.section} ({w.pct}%)</b>: {w.advice}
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