import { useEffect, useState, useCallback } from "react";
import { privateAuth, privateDb } from "../../firebase/firebasePrivate";
import {
  collection, getDocs, setDoc, doc, query, orderBy,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { logout } from "../../services/authService";
import "../../styles/dashboard.css";

const BANK_PREFIX = import.meta.env.VITE_IFSC_PREFIX || "ASBK";

export default function AdminDashboard() {
  const [users,        setUsers]        = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [adminUser,    setAdminUser]    = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [tab,          setTab]          = useState("users"); // "users" | "txns"
  const [approving,    setApproving]    = useState(null);

  // Auth guard
  useEffect(() => {
    const unsub = onAuthStateChanged(privateAuth, (user) => {
      if (!user) { window.location.href = "/"; return; }
      setAdminUser(user);
    });
    return unsub;
  }, []);

  const fetchUsers = useCallback(async () => {
    const snap = await getDocs(collection(privateDb, "users"));
    setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, []);

  const fetchTransactions = useCallback(async () => {
    try {
      const snap = await getDocs(collection(privateDb, "transactions"));
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      all.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setTransactions(all);
    } catch { setTransactions([]); }
  }, []);

  useEffect(() => {
    (async () => {
      await fetchUsers();
      await fetchTransactions();
      setLoading(false);
    })();
  }, [fetchUsers, fetchTransactions]);

  const approveUser = async (user) => {
    setApproving(user.id);
    try {
      // Update user status
      await setDoc(doc(privateDb, "users", user.id), {
        ...user,
        status: "approved",
      });

      // Create bank account
      const accountNumber = `${BANK_PREFIX}${Math.floor(10000 + Math.random() * 90000)}`;
      await setDoc(doc(privateDb, "accounts", user.id), {
        userId:        user.id,
        accountNumber,
        balance:       1000,
        status:        "active",
        createdAt:     new Date(),
      });

      await fetchUsers();
    } catch (err) {
      alert("Approval failed: " + err.message);
    } finally {
      setApproving(null);
    }
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = "/";
  };

  const pending  = users.filter((u) => u.status === "pending");
  const approved = users.filter((u) => u.status === "approved");

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading admin dashboard…</p>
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
            Admin: <strong>{adminUser?.email}</strong>
          </span>
          <button className="btn btn-secondary btn-sm" onClick={handleLogout}
            style={{ color: "white", borderColor: "rgba(255,255,255,0.4)" }}>
            Logout
          </button>
        </div>
      </nav>

      <div className="dashboard-body">
        {/* ── Greeting ── */}
        <div className="dashboard-greeting">
          <h1>Admin Dashboard</h1>
          <p>Manage users, approve accounts, and monitor transactions.</p>
        </div>

        {/* ── Stats ── */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-icon stat-icon-ocean">👥</div>
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{users.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon stat-icon-walnut">⏳</div>
            <div className="stat-label">Pending Approval</div>
            <div className="stat-value" style={{ color: "#c0392b" }}>{pending.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon stat-icon-sky">✅</div>
            <div className="stat-label">Active Customers</div>
            <div className="stat-value">{approved.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon stat-icon-ocean">💸</div>
            <div className="stat-label">Total Transactions</div>
            <div className="stat-value">{transactions.length}</div>
          </div>
        </div>

        {/* ── Tab Switcher ── */}
        <div style={{ display: "flex", gap: 12 }}>
          <button
            className={`btn ${tab === "users" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setTab("users")}
          >
            👤 Users
          </button>
          <button
            className={`btn ${tab === "txns" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setTab("txns")}
          >
            📋 Transactions
          </button>
        </div>

        {/* ── Users Tab ── */}
        {tab === "users" && (
          <div>
            {pending.length > 0 && (
              <>
                <div className="section-header">
                  <h2 className="section-title">⏳ Pending Approval ({pending.length})</h2>
                </div>
                <div className="table-wrap" style={{ marginBottom: 28 }}>
                  <table className="users-table">
                    <thead>
                      <tr>
                        <th>Name / Email</th>
                        <th>Registered</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pending.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{u.name || "—"}</div>
                            <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{u.email}</div>
                          </td>
                          <td style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                            {u.createdAt?.toDate?.()?.toLocaleDateString() || "—"}
                          </td>
                          <td><span className="badge badge-pending">Pending</span></td>
                          <td>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => approveUser(u)}
                              disabled={approving === u.id}
                            >
                              {approving === u.id ? "Approving…" : "✓ Approve"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <div className="section-header">
              <h2 className="section-title">✅ Approved Customers ({approved.length})</h2>
            </div>
            {approved.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">🏦</div>
                <p>No approved customers yet.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>Name / Email</th>
                      <th>Registered</th>
                      <th>Status</th>
                      <th>Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {approved.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{u.name || "—"}</div>
                          <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{u.email}</div>
                        </td>
                        <td style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                          {u.createdAt?.toDate?.()?.toLocaleDateString() || "—"}
                        </td>
                        <td><span className="badge badge-approved">Approved</span></td>
                        <td><span className="badge badge-active">{u.role}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── Transactions Tab ── */}
        {tab === "txns" && (
          <div>
            <div className="section-header">
              <h2 className="section-title">📋 All Transactions</h2>
              <button className="btn btn-secondary btn-sm" onClick={fetchTransactions}>
                ↻ Refresh
              </button>
            </div>
            {transactions.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">💳</div>
                <p>No transactions recorded yet.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>From</th>
                      <th>To</th>
                      <th>Amount</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td style={{ fontFamily: "monospace", fontSize: "0.85rem" }}>{tx.from}</td>
                        <td style={{ fontFamily: "monospace", fontSize: "0.85rem" }}>{tx.to}</td>
                        <td style={{ fontWeight: 600, color: "var(--ocean)" }}>
                          ₹{Number(tx.amount).toLocaleString("en-IN")}
                        </td>
                        <td>
                          <span className={`badge ${tx.type === "inter" ? "badge-pending" : "badge-active"}`}>
                            {tx.type}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${tx.status === "completed" ? "badge-approved" : "badge-pending"}`}>
                            {tx.status}
                          </span>
                        </td>
                        <td style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                          {tx.createdAt?.toDate?.()?.toLocaleString() || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
