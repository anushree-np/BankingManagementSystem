import { privateDb } from "../firebase/firebasePrivate";
import { hubDb } from "../firebase/firebaseHub";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
} from "firebase/firestore";

const OWN_PREFIX = import.meta.env.VITE_IFSC_PREFIX || "ASBK";

/** 🔍 Find account by account number */
const findAccount = async (accountNumber) => {
  const acc = accountNumber.toString().trim();

  const snap = await getDocs(
    query(
      collection(privateDb, "accounts"),
      where("accountNumber", "==", acc)
    )
  );

  if (snap.empty) return null;

  return {
    docId: snap.docs[0].id,
    data: snap.docs[0].data(),
  };
};

/** 🏦 INTRA BANK TRANSFER */
export const intraTransfer = async (
  senderUid,
  toAccountNumber,
  amount
) => {
  const amt = Number(amount);
  const toAcc = toAccountNumber.toString().trim();

  if (!amt || amt <= 0) throw new Error("Invalid amount");

  const senderSnap = await getDocs(
    query(collection(privateDb, "accounts"), where("userId", "==", senderUid))
  );

  if (senderSnap.empty) throw new Error("Sender not found");

  const senderDoc = senderSnap.docs[0];
  const sender = senderDoc.data();

  if (sender.accountNumber === toAcc)
    throw new Error("Cannot transfer to yourself");

  if (Number(sender.balance) < amt)
    throw new Error("Insufficient balance");

  const receiver = await findAccount(toAcc);
  if (!receiver) throw new Error("Receiver not found");

  const txId = "TX" + Date.now();

  // 🔥 Deduct sender
  await setDoc(
    doc(privateDb, "accounts", senderDoc.id),
    { balance: Number(sender.balance) - amt },
    { merge: true }
  );

  // 🔥 Credit receiver
  await setDoc(
    doc(privateDb, "accounts", receiver.docId),
    { balance: Number(receiver.data.balance) + amt },
    { merge: true }
  );

  // 🧾 Save transaction
  await setDoc(doc(privateDb, "transactions", txId), {
    from: sender.accountNumber,
    to: toAcc,
    amount: amt,
    type: "intra",
    status: "completed",
    createdAt: new Date(),
  });

  return {
    txId,
    newBalance: Number(sender.balance) - amt,
  };
};

/** 🌐 INTERBANK TRANSFER */
export const interbankTransfer = async (
  senderUid,
  toAccountNumber,
  amount,
  ifscPrefix
) => {
  const amt = Number(amount);
  const toAcc = toAccountNumber.toString().trim();
  const ifsc = ifscPrefix?.toUpperCase();

  if (!amt || amt <= 0) throw new Error("Invalid amount");
  if (!ifsc) throw new Error("IFSC is required");

  const senderSnap = await getDocs(
    query(collection(privateDb, "accounts"), where("userId", "==", senderUid))
  );

  if (senderSnap.empty) throw new Error("Sender not found");

  const senderDoc = senderSnap.docs[0];
  const sender = senderDoc.data();

  if (sender.accountNumber === toAcc)
    throw new Error("Cannot transfer to yourself");

  if (Number(sender.balance) < amt)
    throw new Error("Insufficient balance");

  const hubId = "HUB" + Date.now();

  // 🔥 Deduct sender
  await setDoc(
    doc(privateDb, "accounts", senderDoc.id),
    { balance: Number(sender.balance) - amt },
    { merge: true }
  );

  // 🔥 Send to HUB
  await setDoc(doc(hubDb, "transfers", hubId), {
    fromAccount: sender.accountNumber,
    fromBank: sender.ifscPrefix || OWN_PREFIX,
    toAccount: toAcc,
    toBank: ifsc,
    amount: amt,
    status: "pending",
    createdAt: new Date(),
  });

  // 🧾 Save local transaction
  await setDoc(doc(privateDb, "transactions", hubId), {
    from: sender.accountNumber,
    to: toAcc,
    amount: amt,
    type: "inter",
    status: "pending",
    createdAt: new Date(),
  });

  return {
    hubId,
    newBalance: Number(sender.balance) - amt,
  };
};

/** 🎯 MAIN HANDLER */
export const handleTransfer = async (
  senderUid,
  toAccountNumber,
  amount,
  ifscPrefix
) => {
  const ifsc = ifscPrefix?.toUpperCase();

  if (!ifsc) throw new Error("IFSC is required");

  if (ifsc === OWN_PREFIX) {
    return intraTransfer(senderUid, toAccountNumber, amount);
  }

  return interbankTransfer(
    senderUid,
    toAccountNumber,
    amount,
    ifsc
  );
};