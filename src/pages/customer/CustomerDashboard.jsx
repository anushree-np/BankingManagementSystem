import { useEffect, useState, useCallback } from "react";
import { privateAuth, privateDb } from "../../firebase/firebasePrivate";
import {
  doc, getDoc,
  collection, query, where, getDocs, orderBy,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { logout } from "../../services/authService";
import TransferForm from "../../components/TransferForm";
import "../../styles/dashboard.css";

export default function CustomerDashboard() {
  const [user,         setUser]         = useState(null);
  const [userData,     setUserData]     = useState(null);
  const [account,      setAccount]      = useState(null);
  const [accountDocId, setAccountDocId] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [balance,      setBalance]      = useState(null); // live-updated on transfer

  const fetchData = useCallback(async (u) => {
    // User doc
    const userSnap = await getDoc(doc(privateDb, "users", u.uid));
    if (userSnap.exists()) setUserData(userSnap.data());

    // Account
    const accSnap = await getDocs(
      query(collection(privateDb, "accounts"), where("userId", "==", u.uid))
    );
    if (!accSnap.empty) {
      const accData = accSnap.docs[0].data();
      setAccount(accData);
      setAccountDocId(accSnap.docs[0].id);
      setBalance(accData.balance);

      // Transactions for this account
      const acctNum = accData.accountNumber;
      const [sentSnap, recvSnap] = await Promise.all([
        getDocs(query(collection(privateDb, "transactions"), where("from", "==", acctNum))),
        getDocs(query(collection(privateDb, "transactions"), where("to",   "==", acctNum))),
      ]);

      const sent = sentSnap.docs.map((d) => ({ id: d.id, dir: "out", ...d.data() }));
      const recv = recvSnap.docs.map((d) => ({ id: d.id, dir: "in",  ...d.data() }));
      const all  = [...sent, ...recv].sort(
        (a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)
      );
      setTransactions(all);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(privateAuth, (u) => {
      if (!u) { window.location.href = "/"; return; }
      setUser(u);
      fetchData(u);
    });
    return unsub;
  }, [fetchData]);

  const handleTransferSuccess = (newBalance) => {
    setBalance(newBalance);
    // Re-fetch transactions
    if (user) fetchData(user);
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = "/";
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading your dashboard…</p>
      </div>
    );
  }

  return (
    <div className="dashboard-root">
      {/* ── Nav ── */}
      <nav className="topnav">
        <div className="topnav-brand">
          <div className="topnav-logo">🏦</div>
          AS Bank
        </div>
        <div className="topnav-actions">
          <span className="topnav-user">
            Hello, <strong>{userData?.name || user?.email?.split("@")[0]}</strong>
          </span>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleLogout}
            style={{ color: "white", borderColor: "rgba(255,255,255,0.4)" }}
          >
            Logout
          </button>
        </div>
      </nav>

      <div className="dashboard-body">
        {/* ── Greeting ── */}
        <div className="dashboard-greeting">
          <h1>Good day, {userData?.name || "Customer"} 👋</h1>
          <p>Here's a summary of your account and recent activity.</p>
        </div>

        {/* ── Account Card ── */}
        {account ? (
          <div className="account-card">
            <div className="account-card-inner">
              <div className="account-type">Savings Account</div>
              <div className="account-number">
                {account.accountNumber.replace(/(.{4})/g, "$1 ").trim()}
              </div>
              <div className="account-balance-label">Available Balance</div>
              <div className="account-balance-amount">
                ₹{Number(balance ?? account.balance).toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </div>
              <div className="account-card-footer">
                <span className="account-status-chip">● {account.status}</span>
                <span className="account-bank-name">AS Bank</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="alert alert-warn">
            ⏳ Your account is being set up. Please check back after admin approval.
          </div>
        )}

        {/* ── Stats ── */}
        {account && (
          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-icon stat-icon-ocean">📤</div>
              <div className="stat-label">Total Sent</div>
              <div className="stat-value">
                ₹{transactions
                  .filter((t) => t.dir === "out")
                  .reduce((s, t) => s + Number(t.amount), 0)
                  .toLocaleString("en-IN")}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon stat-icon-sky">📥</div>
              <div className="stat-label">Total Received</div>
              <div className="stat-value">
                ₹{transactions
                  .filter((t) => t.dir === "in")
                  .reduce((s, t) => s + Number(t.amount), 0)
                  .toLocaleString("en-IN")}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon stat-icon-walnut">🔁</div>
              <div className="stat-label">Transactions</div>
              <div className="stat-value">{transactions.length}</div>
            </div>
          </div>
        )}

        {/* ── Transfer + Transactions ── */}
        {account && (
          <div className="two-col">
            {/* Transfer Form */}
            <TransferForm onSuccess={handleTransferSuccess} />

            {/* Transactions */}
            <div>
              <div className="section-header">
                <h2 className="section-title">Recent Transactions</h2>
                <button className="btn btn-secondary btn-sm" onClick={() => fetchData(user)}>
                  ↻ Refresh
                </button>
              </div>
              {transactions.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">💳</div>
                  <p>No transactions yet.</p>
                </div>
              ) : (
                <div className="tx-list">
                  {transactions.slice(0, 10).map((tx) => (
                    <div className="tx-item" key={tx.id}>
                      <div className="tx-left">
                        <div className={`tx-icon ${tx.dir === "out" ? "tx-icon-out" : "tx-icon-in"}`}>
                          {tx.dir === "out" ? "↑" : "↓"}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500, fontSize: "0.9rem" }}>
                            {tx.dir === "out" ? `To ${tx.to}` : `From ${tx.from}`}
                          </div>
                          <div className="tx-type">{tx.type} · {tx.status}</div>
                        </div>
                      </div>
                      <div>
                        <div className={`tx-amount ${tx.dir === "out" ? "tx-amount-out" : "tx-amount-in"}`}>
                          {tx.dir === "out" ? "−" : "+"} ₹{Number(tx.amount).toLocaleString("en-IN")}
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textAlign: "right" }}>
                          {tx.createdAt?.toDate?.()?.toLocaleDateString() || ""}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
