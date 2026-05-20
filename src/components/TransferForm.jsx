import { useState } from "react";
import { privateAuth } from "../firebase/firebasePrivate";
import { handleTransfer } from "../services/transferService";
import "../styles/transfer.css";

const OWN_PREFIX = import.meta.env.VITE_IFSC_PREFIX || "ASBK";

export default function TransferForm({ onSuccess }) {
  const [tab,     setTab]     = useState("intra"); // "intra" | "inter"
  const [to,      setTo]      = useState("");
  const [amount,  setAmount]  = useState("");
  const [error,   setError]   = useState("");
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);

  const isInter = tab === "inter";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setResult(null); setLoading(true);

    const user = privateAuth.currentUser;
    if (!user) { setError("Not logged in."); setLoading(false); return; }

    try {
      const res = await handleTransfer(user.uid, to.trim().toUpperCase(), amount);
      setResult({ to: to.trim().toUpperCase(), amount, newBalance: res.newBalance, isInter });
      setTo(""); setAmount("");
      if (onSuccess) onSuccess(res.newBalance);
    } catch (err) {
      setError(err.message || "Transfer failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="transfer-card">
      <div className="transfer-card-header">
        <span style={{ fontSize: "1.3rem" }}>💸</span>
        <h3>Send Money</h3>
      </div>

      {/* ── Type Tabs ── */}
      <div className="transfer-type-tabs">
        <button
          className={`transfer-tab ${tab === "intra" ? "active" : ""}`}
          onClick={() => { setTab("intra"); setError(""); setResult(null); }}
        >
          🏦 Within AS Bank
        </button>
        <button
          className={`transfer-tab ${tab === "inter" ? "active" : ""}`}
          onClick={() => { setTab("inter"); setError(""); setResult(null); }}
        >
          🌐 Interbank
        </button>
      </div>

      {/* ── Success ── */}
      {result && (
        <div className="transfer-success">
          <strong>✅ Transfer Successful!</strong>
          <span>Sent ₹{Number(result.amount).toLocaleString("en-IN")} to {result.to}</span>
          {result.isInter && <span style={{ fontSize: "0.8rem" }}>Interbank transfer initiated. Awaiting hub settlement.</span>}
          <span style={{ fontSize: "0.82rem" }}>
            New balance: <strong>₹{Number(result.newBalance).toLocaleString("en-IN")}</strong>
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="transfer-fields">
        {error && <div className="alert alert-error">{error}</div>}

        <div className="field">
          <label>
            {isInter ? "Receiver Account (Other Bank)" : "Receiver Account Number"}
          </label>
          <input
            type="text"
            placeholder={isInter ? "e.g. XYZK12345" : `e.g. ${OWN_PREFIX}12345`}
            value={to}
            onChange={(e) => setTo(e.target.value.toUpperCase())}
            required
          />
        </div>

        <div className="field">
          <label>Amount (₹)</label>
          <input
            type="number"
            placeholder="0.00"
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        {isInter && (
          <div className="transfer-note">
            ℹ️ Interbank transfers go through the hub and may take a moment to reflect in the receiver's account.
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-full"
          disabled={loading}
        >
          {loading ? "Processing…" : `Send ₹${amount ? Number(amount).toLocaleString("en-IN") : "—"}`}
        </button>
      </form>
    </div>
  );
}
