import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
export default function Login() {
  const navigate = useNavigate(),
    [form, setForm] = useState({ email: "", password: "" }),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await api.post("/auth/login", form);
      localStorage.setItem("token", r.data.token);
      localStorage.setItem("user", JSON.stringify(r.data.user));
      navigate("/dashboard");
    } catch (e) {
      setError(
        e.response?.data?.error?.message ||
          e.response?.data?.message ||
          "Can't reach the server",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-wrap">
      <form className="login-form" onSubmit={submit}>
        <div className="brand" style={{ marginBottom: 44 }}>
          Operational Risk Monitor
        </div>
        <h1>Sign in</h1>
        <p className="muted" style={{ marginBottom: 28 }}>
          Use your account to review operational incidents.
        </p>
        <label className="field">
          <span>Email</span>
          <input
            className="control"
            autoComplete="username"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            className="control"
            autoComplete="current-password"
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>
        {error && (
          <div className="inline-error" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}
        <button
          className="btn btn-accent"
          style={{ width: "100%" }}
          disabled={busy}
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
