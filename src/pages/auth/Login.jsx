\import { useState } from "react";
import { login } from "../../services/authService";
import { privateDb } from "../../firebase/firebasePrivate";
import { doc, getDoc } from "firebase/firestore";
import "../../styles/auth.css";

export default function Login({ onSwitch }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // 🔹 Firebase Auth login
      const userCredential = await login(email, password);
      const user = userCredential.user;

      // 🔹 Fetch user data from Firestore
      const userDoc = await getDoc(doc(privateDb, "users", user.uid));

      if (!userDoc.exists()) {
        throw new Error("User data not found");
      }

      const userData = userDoc.data();

      // 🔹 Check approval
      if (userData.status !== "approved") {
        throw new Error("Account not approved yet");
      }

      // 🔹 Role-based redirect
      if (userData.role === "admin") {
        window.location.href = "/admin";
      } else {
        window.location.href = "/customer";
      }

    } catch (err) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-root">
      {/* ── Hero ── */}
      <div className="auth-hero">
        <div className="hero-brand">
          <div className="hero-logo">🏦</div>
          <span className="hero-brand-name">AS Bank</span>
        </div>

        <div className="hero-content">
          <h1>Banking made simple &amp; secure</h1>
          <p>
            Manage your finances, transfer money instantly, and track
            every transaction — all in one place.
          </p>
        </div>
      </div>

      {/* ── Form ── */}
      <div className="auth-form-panel">
        <div className="auth-form-inner">
          <div className="auth-heading">
            <h2>Welcome back</h2>
            <p>Sign in to your account to continue.</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleLogin} className="auth-fields">
            <div className="field">
              <label>Email address</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label>Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-full"
              disabled={loading}
            >
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>

          <div className="divider">or</div>

          <p className="auth-footer-link">
            Don&apos;t have an account?{" "}
            <button onClick={onSwitch}>Create one</button>
          </p>
        </div>
      </div>
    </div>
  );
}