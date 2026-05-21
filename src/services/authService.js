import { privateAuth, privateDb } from "../firebase/firebasePrivate";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";

/** SIGNUP */
export const signup = async (email, password, name = "") => {
  const cred = await createUserWithEmailAndPassword(
    privateAuth,
    email,
    password
  );

  const user = cred.user;

  // 🔥 CREATE USER DOC (only here OR in Signup.jsx — not both)
  await setDoc(doc(privateDb, "users", user.uid), {
    email: user.email,
    name: name || email.split("@")[0],
    role: "customer",
    status: "pending",
    createdAt: new Date(),
  });

  return cred;
};

/** LOGIN */
export const login = async (email, password) => {
  const cred = await signInWithEmailAndPassword(
    privateAuth,
    email,
    password
  );

  const user = cred.user;

  const snap = await getDoc(doc(privateDb, "users", user.uid));

  if (!snap.exists()) {
    throw new Error("User record not found");
  }

  const userData = snap.data();

  // 🔐 STATUS CHECK
  if (userData.status !== "approved") {
    throw new Error("Account not approved yet");
  }

  return {
    user,
    userData,
  };
};

/** LOGOUT */
export const logout = async () => {
  return await signOut(privateAuth);
};