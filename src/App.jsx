import { useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { privateAuth, privateDb } from "./firebase/firebasePrivate";
import Login    from "./pages/auth/Login";
import Signup   from "./pages/auth/Signup";
import AdminDashboard    from "./pages/admin/AdminDashboard";
import CustomerDashboard from "./pages/customer/CustomerDashboard";

function App() {
  const [showSignup, setShowSignup] = useState(false);
  const [checking,   setChecking]   = useState(true);

  const path = window.location.pathname;

  // If already on a dashboard path, render directly
  if (path === "/admin")    return <AdminDashboard />;
  if (path === "/customer") return <CustomerDashboard />;

  // On the root path, check if user already logged in and redirect
  useEffect(() => {
    const unsub = onAuthStateChanged(privateAuth, async (user) => {
      if (user) {
        const snap = await getDoc(doc(privateDb, "users", user.uid));
        if (snap.exists()) {
          const { role, status } = snap.data();
          if (status === "approved") {
            window.location.href = role === "admin" ? "/admin" : "/customer";
            return;
          }
        }
      }
      setChecking(false);
    });
    return unsub;
  }, []);

  if (checking) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  return showSignup
    ? <Signup   onSwitch={() => setShowSignup(false)} />
    : <Login    onSwitch={() => setShowSignup(true)}  />;
}

export default App;
