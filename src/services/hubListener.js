import { hubDb }     from "../firebase/firebaseHub";
import { privateDb } from "../firebase/firebasePrivate";
import {
  collection, onSnapshot, query, where,
  getDocs, doc, setDoc,
} from "firebase/firestore";

const OWN_PREFIX = import.meta.env.VITE_IFSC_PREFIX || "ASBK";

export const startHubListener = () => {
  const q = query(
    collection(hubDb, "transfers"),
    where("status", "==", "pending")
  );

  const unsubscribe = onSnapshot(q, async (snapshot) => {
    for (const transferDoc of snapshot.docs) {
      const transfer   = transferDoc.data();
      const transferId = transferDoc.id;

      // Only process transfers destined for this bank
      if (!transfer.toAccount?.toUpperCase().startsWith(OWN_PREFIX.toUpperCase())) {
        continue;
      }

      // Find receiver account in this bank
      const receiverSnap = await getDocs(
        query(
          collection(privateDb, "accounts"),
          where("accountNumber", "==", transfer.toAccount)
        )
      );
      if (receiverSnap.empty) continue;

      const receiverDocId = receiverSnap.docs[0].id;
      const receiver = receiverSnap.docs[0].data();

      // Credit receiver
      await setDoc(doc(privateDb, "accounts", receiverDocId), {
        ...receiver,
        balance: receiver.balance + transfer.amount,
      });

      // Save transaction in private DB
      await setDoc(doc(privateDb, "transactions", transferId), {
        from:      transfer.fromAccount || transfer.fromBank,
        to:        transfer.toAccount,
        amount:    transfer.amount,
        type:      "inter",
        status:    "completed",
        createdAt: new Date(),
      });

      // Mark completed in hub
      await setDoc(doc(hubDb, "transfers", transferId), {
        ...transfer,
        status: "completed",
      });

      console.info(`[HubListener] Credited ₹${transfer.amount} → ${transfer.toAccount}`);
    }
  });

  return unsubscribe;
};
