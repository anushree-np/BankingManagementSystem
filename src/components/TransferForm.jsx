import { useState } from "react";
import { privateAuth } from "../firebase/firebasePrivate";
import { handleTransfer } from "../services/transferService";
import "../styles/transfer.css";

const OWN_PREFIX = import.meta.env.VITE_IFSC_PREFIX || "ASBK";

export default function TransferForm({ onSuccess }) {
  const [tab, setTab] = useState("intra");

  const [ifsc, setIfsc] = useState("");
  const [bankName, setBankName] = useState("");
  const [account, setAccount] = useState("");
  const [amount, setAmount] = useState("");

  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const isInter = ifsc && !ifsc.startsWith(OWN_PREFIX);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    const user = privateAuth.currentUser;

    if (!user) {
      setError("Not logged in.");
      setLoading(false);
      return;
    }

    try {
      const fullAccount = (ifsc + account).toUpperCase();

      const res = await handleTransfer(
        user.uid,
        fullAccount,
        amount,
        bankName
      );

      setResult({
        to: fullAccount,
        amount,
        newBalance: res.newBalance,
        isInter,
      });

      setIfsc("");
      setBankName("");
      setAccount("");
      setAmount("");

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

      {/* Tabs */}
      <div className="transfer-type-tabs">
        <button
          className={`transfer-tab ${tab === "intra" ? "active" : ""}`}
          onClick={() => {
            setTab("intra");
            setError("");
            setResult(null);
            setIfsc(OWN_PREFIX);
          }}
        >
          🏦 Within AS Bank
        </button>

        <button
          className={`transfer-tab ${tab === "inter" ? "active" : ""}`}
          onClick={() => {
            setTab("inter");
            setError("");
            setResult(null);
            setIfsc("");
          }}
        >
          🌐 Interbank
        </button>
      </div>

      {/* Success */}
      {result && (
        <div className="transfer-success">
          <strong>✅ Transfer Successful!</strong>
          <span>
            Sent ₹{Number(result.amount).toLocaleString("en-IN")} to{" "}
            {result.to}
          </span>

          {result.isInter && (
            <span style={{ fontSize: "0.8rem" }}>
              Interbank transfer initiated via hub
            </span>
          )}

          <span style={{ fontSize: "0.82rem" }}>
            New balance:{" "}
            <strong>
              ₹{Number(result.newBalance).toLocaleString("en-IN")}
            </strong>
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="transfer-fields">
        {error && <div className="alert alert-error">{error}</div>}

        {/* IFSC */}
        <div className="field">
          <label>IFSC Prefix</label>
          <input
            type="text"
            placeholder="e.g. ASBK / XYZK"
            value={ifsc}
            onChange={(e) => setIfsc(e.target.value.toUpperCase())}
            required
          />
        </div>

        {/* BANK NAME (ONLY INTERBANK) */}
        {isInter && (
          <div className="field">
            <label>Bank Name</label>
            <input
              type="text"
              placeholder="e.g. XYZ Bank"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              required
            />
          </div>
        )}

        {/* ACCOUNT NUMBER */}
        <div className="field">
          <label>Account Number</label>
          <input
            type="text"
            placeholder="e.g. 12345"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            required
          />
        </div>

        {/* AMOUNT */}
        <div className="field">
          <label>Amount (₹)</label>
          <input
            type="number"
            placeholder="0.00"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        {isInter && (
          <div className="transfer-note">
            ℹ️ Interbank transfers go through hub and may take time
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-full"
          disabled={loading}
        >
          {loading
            ? "Processing…"
            : `Send ₹${
                amount ? Number(amount).toLocaleString("en-IN") : "—"
              }`}
        </button>
      </form>
    </div>
  );
}