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

const OWN_PREFIX = import.meta.env.VITE_IFSC_PREFIX || "ASBK";

export const startHubListener = () => {
  const q = query(
    collection(hubDb, "transfers"),
    where("status", "==", "pending")
  );

  const unsubscribe = onSnapshot(q, async (snapshot) => {
    for (const transferDoc of snapshot.docs) {
      const transfer = transferDoc.data();
      const transferId = transferDoc.id;

      const toAccount = transfer.toAccount?.toUpperCase();

      // 🔒 Skip invalid
      if (!toAccount) continue;

      // 🔒 Only process this bank
      if (!toAccount.startsWith(OWN_PREFIX.toUpperCase())) {
        continue;
      }

      // 🔒 Check if already processed (VERY IMPORTANT)
      const existingTxn = await getDoc(
        doc(privateDb, "transactions", transferId)
      );
      if (existingTxn.exists()) continue;

      // 🔍 Find receiver
      const receiverSnap = await getDocs(
        query(
          collection(privateDb, "accounts"),
          where("accountNumber", "==", toAccount)
        )
      );

      if (receiverSnap.empty) continue;

      const receiverDoc = receiverSnap.docs[0];
      const receiver = receiverDoc.data();

      const amount = Number(transfer.amount || 0);
      if (amount <= 0) continue;

      // 💰 Credit receiver
      await setDoc(doc(privateDb, "accounts", receiverDoc.id), {
        ...receiver,
        balance: Number(receiver.balance) + amount,
      });

      // 🧾 Save transaction
      await setDoc(doc(privateDb, "transactions", transferId), {
        from: transfer.fromAccount || transfer.fromBank,
        to: toAccount,
        amount: amount,
        type: "inter",
        status: "completed",
        createdAt: new Date(),
      });

      // ✅ Mark completed in hub
      await setDoc(doc(hubDb, "transfers", transferId), {
        ...transfer,
        status: "completed",
      });

      console.info(
        `[HubListener] Credited ₹${amount} → ${toAccount}`
      );
    }
  });

  return unsubscribe;
};