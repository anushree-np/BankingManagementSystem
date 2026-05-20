import { useEffect, useState, useCallback } from "react";
import { privateAuth, privateDb } from "../../firebase/firebasePrivate";
import {
  collection,
  getDocs,
  setDoc,
  doc,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { logout } from "../../services/authService";
import "../../styles/dashboard.css";

const BANK_PREFIX = import.meta.env.VITE_IFSC_PREFIX || "ASBK";
const BANK_NAME = "AS Bank";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("users");
  const [approving, setApproving] = useState(null);

  // 🔹 Auth Guard
  useEffect(() => {
    const unsub = onAuthStateChanged(privateAuth, (user) => {
      if (!user) {
        window.location.href = "/";
        return;
      }
      setAdminUser(user);
    });
    return unsub;
  }, []);

  // 🔹 Fetch Users
  const fetchUsers = useCallback(async () => {
    const snap = await getDocs(collection(privateDb, "users"));
    setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, []);

  // 🔹 Fetch Transactions
  const fetchTransactions = useCallback(async () => {
    try {
      const snap = await getDocs(collection(privateDb, "transactions"));
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

      all.sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() || 0) -
          (a.createdAt?.toMillis?.() || 0)
      );

      setTransactions(all);
    } catch {
      setTransactions([]);
    }
  }, []);

  // 🔹 Initial Load
  useEffect(() => {
    (async () => {
      await fetchUsers();
      await fetchTransactions();
      setLoading(false);
    })();
  }, [fetchUsers, fetchTransactions]);

  // 🔥 APPROVE USER (UPDATED)
  const approveUser = async (user) => {
    setApproving(user.id);

    try {
      // Update user
      await setDoc(doc(privateDb, "users", user.id), {
        ...user,
        status: "approved",
      });

      // Create account
      const accountNumber =
        BANK_PREFIX + Math.floor(10000 + Math.random() * 90000);

      await setDoc(doc(privateDb, "accounts", user.id), {
        userId: user.id,
        accountNumber: accountNumber,
        bankName: BANK_NAME,        // ✅ added
        ifscPrefix: BANK_PREFIX,    // ✅ added
        balance: 1000,
        status: "active",
        createdAt: new Date(),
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

  const pending = users.filter((u) => u.status === "pending");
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
      {/* NAV */}
      <nav className="topnav">
        <div className="topnav-brand">
          <div className="topnav-logo">🏦</div>
          AS Bank
        </div>

        <div className="topnav-actions">
          <span className="topnav-user">
            Admin: <strong>{adminUser?.email}</strong>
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
        {/* HEADER */}
        <div className="dashboard-greeting">
          <h1>Admin Dashboard</h1>
          <p>Manage users, approve accounts, and monitor transactions.</p>
        </div>

        {/* STATS */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-icon stat-icon-ocean">👥</div>
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{users.length}</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-icon-walnut">⏳</div>
            <div className="stat-label">Pending</div>
            <div className="stat-value" style={{ color: "#c0392b" }}>
              {pending.length}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-icon-sky">✅</div>
            <div className="stat-label">Approved</div>
            <div className="stat-value">{approved.length}</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-icon-ocean">💸</div>
            <div className="stat-label">Transactions</div>
            <div className="stat-value">{transactions.length}</div>
          </div>
        </div>

        {/* TAB SWITCH */}
        <div style={{ display: "flex", gap: 12 }}>
          <button
            className={`btn ${tab === "users" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setTab("users")}
          >
            Users
          </button>

          <button
            className={`btn ${tab === "txns" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setTab("txns")}
          >
            Transactions
          </button>
        </div>

        {/* USERS */}
        {tab === "users" && (
          <>
            {pending.map((u) => (
              <div key={u.id}>
                <p>{u.email}</p>
                <p>{u.status}</p>

                <button
                  onClick={() => approveUser(u)}
                  disabled={approving === u.id}
                >
                  {approving === u.id ? "Approving..." : "Approve"}
                </button>
              </div>
            ))}
          </>
        )}

        {/* TRANSACTIONS */}
        {tab === "txns" && (
          <>
            {transactions.map((tx) => (
              <div key={tx.id}>
                <p>{tx.from} → {tx.to}</p>
                <p>₹{tx.amount}</p>
                <p>{tx.status}</p>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}