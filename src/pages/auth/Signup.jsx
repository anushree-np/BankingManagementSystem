import { useState } from "react";
import { signup } from "../../services/authService";
import { privateDb } from "../../firebase/firebasePrivate";
import { doc, setDoc } from "firebase/firestore";
import "../../styles/auth.css";

export default function Signup({ onSwitch }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // 🔹 Create user in Firebase Auth
      const userCredential = await signup(email, password);
      const user = userCredential.user;

      // 🔥 CREATE USER IN FIRESTORE (CRITICAL)
      await setDoc(doc(privateDb, "users", user.uid), {
        name: name,
        email: email,
        role: "customer",
        status: "pending",
        createdAt: new Date(),
      });

      setSuccess(true);

    } catch (err) {
      setError(err.message || "Signup failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-root">
      {/* Hero */}
      <div className="auth-hero">
        <div className="hero-brand">
          <div className="hero-logo">🏦</div>
          <span className="hero-brand-name">AS Bank</span>
        </div>

        <div className="hero-content">
          <h1>Open your account today</h1>
          <p>
            Join thousands of customers who trust AS Bank for safe,
            fast, and reliable banking services.
          </p>
        </div>

        <div className="hero-stats">
          <div>
            <div className="hero-stat-num">₹0</div>
            <div className="hero-stat-label">Hidden fees</div>
          </div>
          <div>
            <div className="hero-stat-num">24/7</div>
            <div className="hero-stat-label">Support</div>
          </div>
          <div>
            <div className="hero-stat-num">256-bit</div>
            <div className="hero-stat-label">Encryption</div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="auth-form-panel">
        <div className="auth-form-inner">
          <div className="auth-heading">
            <h2>Create account</h2>
            <p>
              Fill in your details to get started. An admin will approve your account.
            </p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {success ? (
            <div className="alert alert-success">
              <strong>Registration successful!</strong>
              <br />
              Your account is pending admin approval.
              <br /><br />
              <button
                className="btn btn-secondary btn-sm"
                onClick={onSwitch}
              >
                Back to Login
              </button>
            </div>
          ) : (
            <form onSubmit={handleSignup} className="auth-fields">
              <div className="field">
                <label>Full name</label>
                <input
                  type="text"
                  placeholder="Arjun Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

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
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg btn-full"
                disabled={loading}
              >
                {loading ? "Creating account…" : "Create Account"}
              </button>
            </form>
          )}

          {!success && (
            <>
              <div className="divider">or</div>
              <p className="auth-footer-link">
                Already have an account?{" "}
                <button onClick={onSwitch}>Sign in</button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}