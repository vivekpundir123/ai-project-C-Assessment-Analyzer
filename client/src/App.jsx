import { Routes, Route, Navigate, Link, useNavigate } from "react-router-dom";
import { getToken, clearToken } from "./api";
import Auth from "./pages/Auth";
import Upload from "./pages/Upload";
import History from "./pages/History";
import Report from "./pages/Report";

function Protected({ children }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

function Nav() {
  const navigate = useNavigate();
  if (!getToken()) return null;

  const logout = () => {
    clearToken();
    navigate("/login");
  };

  return (
    <nav style={{ display: "flex", gap: 16, alignItems: "center", padding: "12px 24px", background: "#1565c0", color: "#fff" }}>
      <b>C Assessment Analyzer</b>
      <Link to="/" style={{ color: "#fff" }}>New Analysis</Link>
      <Link to="/history" style={{ color: "#fff" }}>History</Link>
      <span style={{ marginLeft: "auto" }}>{localStorage.getItem("userName")}</span>
      <button onClick={logout}>Logout</button>
    </nav>
  );
}

export default function App() {
  return (
    <>
      <Nav />
      <div style={{ maxWidth: 950, margin: "24px auto", padding: "0 16px" }}>
        <Routes>
          <Route path="/login" element={<Auth />} />
          <Route path="/" element={<Protected><Upload /></Protected>} />
          <Route path="/history" element={<Protected><History /></Protected>} />
          <Route path="/report/:id" element={<Protected><Report /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </>
  );
}