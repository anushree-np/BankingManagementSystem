import { useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { privateAuth, privateDb } from "./firebase/firebasePrivate";

import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import AdminDashboard from "./pages/admin/AdminDashboard";
import CustomerDashboard from "./pages/customer/CustomerDashboard";

function App() {
  const [showSignup, setShowSignup] = useState(false);
  const [checking, setChecking] = useState(true);
  const [route, setRoute] = useState(window.location.pathname);

  useEffect(() => {
    const unsub = onAuthStateChanged(privateAuth, async (user) => {
      if (user) {
        const snap = await getDoc(doc(privateDb, "users", user.uid));

        if (snap.exists()) {
          const { role, status } = snap.data();

          if (status === "approved") {
            const newRoute = role === "admin" ? "/admin" : "/customer";
            setRoute(newRoute);
            window.history.pushState({}, "", newRoute);
            setChecking(false);
            return;
          }
        }
      }

      setChecking(false);
    });

    return unsub;
  }, []);

  // ⛔ WAIT UNTIL AUTH CHECK FINISHES
  if (checking) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
      </div>
    );
  }

  // ✅ ROUTING AFTER HOOKS
  if (route === "/admin") return <AdminDashboard />;
  if (route === "/customer") return <CustomerDashboard />;

  // ✅ DEFAULT (LOGIN / SIGNUP)
  return showSignup ? (
    <Signup onSwitch={() => setShowSignup(false)} />
  ) : (
    <Login onSwitch={() => setShowSignup(true)} />
  );
}

export default App;