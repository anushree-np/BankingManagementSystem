import { useEffect, useState, useCallback } from "react";
import { privateAuth, privateDb } from "../../firebase/firebasePrivate";
import { collection, getDocs, setDoc, doc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { logout } from "../../services/authService";
import "../../styles/dashboard.css";

const BANK_PREFIX = import.meta.env.VITE_IFSC_PREFIX || "ASBK";
const BANK_NAME = import.meta.env.VITE_BANK_NAME || "AS Bank";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("users");
  const [approving, setApproving] = useState(null);

  // 🔐 Auth Guard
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

  // 👥 Fetch Users
  const fetchUsers = useCallback(async () => {
    const snap = await getDocs(collection(privateDb, "users"));
    setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, []);

  // 💸 Fetch Transactions
  const fetchTransactions = useCallback(async () => {
    try {
      const snap = await getDocs(collection(privateDb, "transactions"));
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

      all.sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0),
      );

      setTransactions(all);
    } catch {
      setTransactions([]);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await fetchUsers();
      await fetchTransactions();
      setLoading(false);
    })();
  }, [fetchUsers, fetchTransactions]);

  // ✅ APPROVE USER (NUMERIC ACCOUNT)
  const approveUser = async (user) => {
    setApproving(user.id);

    try {
      // Update user status
      await setDoc(doc(privateDb, "users", user.id), {
        ...user,
        status: "approved",
      });

      // 🔥 Numeric Account Number (10 digits)
      const accountNumber = Math.floor(
        1000000000 + Math.random() * 9000000000,
      ).toString();

      await setDoc(doc(privateDb, "accounts", user.id), {
        userId: user.id,
        accountNumber: accountNumber,
        bankName: BANK_NAME,
        ifscPrefix: BANK_PREFIX,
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
          {BANK_NAME}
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
          <p>Manage users and transactions</p>
        </div>

        {/* STATS */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{users.length}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Pending</div>
            <div className="stat-value">{pending.length}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Approved</div>
            <div className="stat-value">{approved.length}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Transactions</div>
            <div className="stat-value">{transactions.length}</div>
          </div>
        </div>

        {/* TAB */}
        <div style={{ display: "flex", gap: 10 }}>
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
            <h3>Pending Users</h3>

            {pending.map((u) => (
              <div key={u.id}>
                <p>{u.email}</p>

                <button
                  className="btn btn-primary btn-sm"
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
            <h3>Transactions</h3>

            {transactions.map((tx) => (
              <div key={tx.id}>
                <p>
                  {tx.from} → {tx.to}
                </p>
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
