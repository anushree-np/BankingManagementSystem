import { useState, useEffect } from "react";
import { privateAuth } from "../firebase/firebasePrivate";
import { hubDb } from "../firebase/firebaseHub";
import { collection, getDocs } from "firebase/firestore";
import { handleTransfer } from "../services/transferService";
import "../styles/transfer.css";

const OWN_PREFIX = import.meta.env.VITE_IFSC_PREFIX || "ASBK";

export default function TransferForm({ onSuccess }) {
  const [tab, setTab] = useState("intra");

  const [ifsc, setIfsc] = useState("");
  const [bankName, setBankName] = useState("");
  const [account, setAccount] = useState("");
  const [amount, setAmount] = useState("");

  const [banks, setBanks] = useState([]);

  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const isInter = tab === "inter";

  // 🔥 Fetch banks from HUB
  useEffect(() => {
    const fetchBanks = async () => {
      try {
        const snap = await getDocs(collection(hubDb, "banks"));
        const list = snap.docs.map((d) => d.data());
        setBanks(list);
      } catch (err) {
        console.error("Error fetching banks:", err);
      }
    };

    fetchBanks();
  }, []);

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
      // ✅ VALIDATIONS
      if (!ifsc) throw new Error("Select bank / IFSC");
      if (!account) throw new Error("Enter account number");

      // ❌ Prevent wrong usage
      if (!isInter && ifsc !== OWN_PREFIX) {
        throw new Error("Use Interbank for other banks");
      }

      if (isInter && ifsc === OWN_PREFIX) {
        throw new Error("Use Within AS Bank for same bank");
      }

      // ✅ FULL ACCOUNT NUMBER (VERY IMPORTANT)
      const fullAccount = `${ifsc}${account}`.toUpperCase();

      const res = await handleTransfer(
        user.uid,
        fullAccount,
        amount,
        ifsc
      );

      setResult({
        to: fullAccount,
        amount,
        newBalance: res.newBalance,
        isInter,
      });

      // reset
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
            setIfsc(OWN_PREFIX);
            setBankName("AS Bank");
            setError("");
            setResult(null);
          }}
        >
          🏦 Within AS Bank
        </button>

        <button
          className={`transfer-tab ${tab === "inter" ? "active" : ""}`}
          onClick={() => {
            setTab("inter");
            setIfsc("");
            setBankName("");
            setError("");
            setResult(null);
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

        {/* 🔥 BANK DROPDOWN */}
        <div className="field">
          <label>Select Bank</label>
          <select
            value={ifsc}
            onChange={(e) => {
              const selected = banks.find(
                (b) => b.ifscPrefix === e.target.value
              );
              setIfsc(e.target.value);
              setBankName(selected?.bankName || "");
            }}
            required
          >
            <option value="">-- Select Bank --</option>

            {/* Own bank */}
            {!isInter && (
              <option value={OWN_PREFIX}>AS Bank</option>
            )}

            {/* Other banks */}
            {banks
              .filter((b) => b.ifscPrefix !== OWN_PREFIX)
              .map((b, i) => (
                <option key={i} value={b.ifscPrefix}>
                  {b.bankName}
                </option>
              ))}
          </select>
        </div>

        {/* ACCOUNT NUMBER */}
        <div className="field">
          <label>Account Number</label>
          <input
            type="text"
            placeholder="e.g. 1234567890"
            value={account}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, ""); // only numbers
              setAccount(val);
            }}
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
            ℹ️ Interbank transfers go through hub and may take a moment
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