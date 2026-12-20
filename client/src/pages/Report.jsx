import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, downloadReport } from "../api";
import ReportView from "../components/ReportView";

export default function Report() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/assessments/${id}`).then(setData).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p style={{ color: "#c62828" }}>{error}</p>;
  if (!data) return <p>Loading...</p>;

  return (
    <>
      <Link to="/history">Back to History</Link>
      <h1 style={{ marginBottom: 4 }}>{data.title}</h1>
      <p style={{ marginTop: 0, color: "#555" }}>
        {data.batch && `${data.batch} | `}{data.studentCount} students | {new Date(data.createdAt).toLocaleString()}
      </p>
      <button onClick={() => downloadReport(id).catch((e) => setError(e.message))}>
        Download CSV Report
      </button>
      <ReportView data={data} />
    </>
  );
}