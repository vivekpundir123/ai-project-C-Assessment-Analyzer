import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

export default function History() {
  const [list, setList] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api("/assessments")
      .then(setList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const remove = async (id) => {
    if (!window.confirm("Delete this assessment?")) return;
    try {
      await api(`/assessments/${id}`, { method: "DELETE" });
      setList(list.filter((a) => a._id !== id));
    } catch (e) {
      setError(e.message);
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <>
       <h2>History</h2>
      {error && <p className="error">{error}</p>}
      {list.length === 0 ? (
        <p>
          No assessments yet. <Link to="/">Run your first analysis</Link>
        </p>
      ) : (
        <div className="table-wrap">
          <table className="history-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Batch</th>
                <th>Students</th>
                <th>Re-teach priority</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map((a) => (
                <tr key={a._id}>
                  <td data-label="Title">
                    <Link to={`/report/${a._id}`}>{a.title}</Link>
                  </td>
                  <td data-label="Batch">{a.batch || "-"}</td>
                  <td data-label="Students">{a.studentCount}</td>
                  <td data-label="Re-teach priority">
                    {a.weakestSection?.section} ({a.weakestSection?.avg}%)
                  </td>
                  <td data-label="Date">{new Date(a.createdAt).toLocaleDateString()}</td>
                  <td className="actions">
                    <button onClick={() => remove(a._id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}