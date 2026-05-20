import { hubDb } from "../firebase/firebaseHub";
import { privateDb } from "../firebase/firebasePrivate";
import {
  collection,
  onSnapshot,
  query,
  where,
  getDocs,
  doc,
  setDoc,
  getDoc,
} from "firebase/firestore";

export const startHubListener = () => {
  const q = query(
    collection(hubDb, "transfers"),
    where("status", "==", "pending"),
  );

  const unsubscribe = onSnapshot(q, async (snapshot) => {
    for (const transferDoc of snapshot.docs) {
      const transfer = transferDoc.data();
      const id = transferDoc.id;

      const toAccount = transfer.toAccount?.toString();
      if (!toAccount) continue;

      // ✅ prevent duplicate processing
      const existing = await getDoc(doc(privateDb, "transactions", id));
      if (existing.exists() && existing.data().status === "completed") continue;

      // ✅ find receiver in YOUR DB
      const receiverSnap = await getDocs(
        query(
          collection(privateDb, "accounts"),
          where("accountNumber", "==", toAccount),
        ),
      );

      if (receiverSnap.empty) {
        console.log("Receiver not found in this bank:", toAccount);
        continue;
      }

      const receiverDoc = receiverSnap.docs[0];
      const receiver = receiverDoc.data();

      const amt = Number(transfer.amount || 0);
      if (amt <= 0) continue;

      // ✅ CREDIT
      await setDoc(
        doc(privateDb, "accounts", receiverDoc.id),
        { balance: Number(receiver.balance) + amt },
        { merge: true },
      );

      // ✅ UPDATE LOCAL TX
      await setDoc(
        doc(privateDb, "transactions", id),
        { status: "completed" },
        { merge: true },
      );

      // ✅ UPDATE HUB
      await setDoc(
        doc(hubDb, "transfers", id),
        { status: "completed" },
        { merge: true },
      );

      console.log("✅ Transfer completed:", amt, "→", toAccount);
    }
  });

  return unsubscribe;
};
