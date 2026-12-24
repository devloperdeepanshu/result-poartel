import { useState } from "react";
import { ShieldCheck, LockKeyhole, Loader2 } from "lucide-react";
import api, { setToken } from "../services/api";

function LoginView({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        username: username.trim(),
        password,
      });

      const token = response.data?.token;
      if (!token) {
        throw new Error("Server did not return an auth token.");
      }

      setToken(token);
      onLogin();
    } catch (err) {
      if (!err.response) {
        setError(
          "Cannot reach the backend API. Check VITE_API_URL and make sure the server is running."
        );
      } else if (err.response.status === 401) {
        setError("Invalid username or password.");
      } else {
        setError(err.response?.data?.message || "Login failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 p-8 shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-400 text-slate-950">
          <ShieldCheck size={24} />
        </div>

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-white">
          Result<span className="text-brand-400">Board</span> Control
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Sign in with your admin account to manage public website Maintenance Mode.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="admin-username"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Username
            </label>
            <input
              id="admin-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter admin username"
              autoComplete="username"
              required
              disabled={loading}
              className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-brand-400"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              required
              disabled={loading}
              className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-brand-400"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-brand-300 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                <LockKeyhole size={16} />
                Sign In
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default LoginView;
