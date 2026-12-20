import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, setToken } from "../api";

export default function Auth() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const body = isLogin ? { email: form.email, password: form.password } : form;
      const data = await api(isLogin ? "/auth/login" : "/auth/register", {
        method: "POST",
        body,
      });
      setToken(data.token);
      localStorage.setItem("userName", data.user.name);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: 380,
        margin: "60px auto",
        background: "#fff",
        padding: 24,
        borderRadius: 8,
        boxShadow: "0 1px 6px rgba(0,0,0,.15)",
      }}
    >
      <h2>{isLogin ? "Faculty Login" : "Faculty Registration"}</h2>
      <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
        {!isLogin && (
          <input name="name" placeholder="Full name" value={form.name} onChange={change} required />
        )}
        <input
          name="email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={change}
          required
        />
        <input
          name="password"
          type="password"
          placeholder="Password (min 6 characters)"
          value={form.password}
          onChange={change}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? "Please wait..." : isLogin ? "Login" : "Register"}
        </button>
      </form>
      {error && <p style={{ color: "#c62828" }}>{error}</p>}
      <p>
        {isLogin ? "Need a new account? " : "Already have an account? "}
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setIsLogin(!isLogin);
            setError("");
          }}
        >
          {isLogin ? "Register" : "Login"}
        </a>
      </p>
    </div>
  );
}