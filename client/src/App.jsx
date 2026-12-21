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
    <nav className="nav">
      <b className="nav-brand">C Assessment Analyzer</b>
      <Link to="/">New Analysis</Link>
      <Link to="/history">History</Link>
      <span className="nav-user">{localStorage.getItem("userName")}</span>
      <button onClick={logout}>Logout</button>
    </nav>
  );
}

export default function App() {
  return (
    <>
      <Nav />
      <div className="page">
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