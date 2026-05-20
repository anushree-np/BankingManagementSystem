import { privateAuth, privateDb } from "../firebase/firebasePrivate";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";

/** Sign up a new user and create their Firestore user doc */
export const signup = async (email, password, name = "") => {
  const cred = await createUserWithEmailAndPassword(privateAuth, email, password);
  const user = cred.user;

  await setDoc(doc(privateDb, "users", user.uid), {
    email: user.email,
    name: name || email.split("@")[0],
    role: "customer",
    status: "pending",
    createdAt: new Date(),
  });

  return cred;
};

/** Login: returns { user, userData } after checking role & status */
export const login = async (email, password) => {
  const cred = await signInWithEmailAndPassword(privateAuth, email, password);
  const user = cred.user;

  const snap = await getDoc(doc(privateDb, "users", user.uid));
  if (!snap.exists()) throw new Error("User record not found.");

  const userData = snap.data();

  if (userData.status === "pending") {
    throw new Error("Your account is pending admin approval.");
  }

  return { user, userData };
};

/** Logout */
export const logout = () => signOut(privateAuth);
