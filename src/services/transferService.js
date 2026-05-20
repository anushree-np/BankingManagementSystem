import { privateDb } from "../firebase/firebasePrivate";
import { hubDb }      from "../firebase/firebaseHub";
import {
  collection, query, where, getDocs,
  doc, setDoc,
} from "firebase/firestore";

const OWN_PREFIX = import.meta.env.VITE_IFSC_PREFIX || "ASBK";
const BANK_NAME  = import.meta.env.VITE_BANK_NAME   || "AS Bank";

/** Resolve account doc by accountNumber. Returns { docId, data } or null */
const findAccount = async (accountNumber) => {
  const snap = await getDocs(
    query(collection(privateDb, "accounts"), where("accountNumber", "==", accountNumber))
  );
  if (snap.empty) return null;
  return { docId: snap.docs[0].id, data: snap.docs[0].data() };
};

/** Intra-bank transfer */
export const intraTransfer = async (senderUid, toAccountNumber, amount) => {
  const amt = Number(amount);
  if (!amt || amt <= 0) throw new Error("Enter a valid amount.");

  // Sender account
  const senderSnap = await getDocs(
    query(collection(privateDb, "accounts"), where("userId", "==", senderUid))
  );
  if (senderSnap.empty) throw new Error("Sender account not found.");

  const senderDocId = senderSnap.docs[0].id;
  const sender = senderSnap.docs[0].data();

  if (sender.accountNumber === toAccountNumber) throw new Error("Cannot transfer to yourself.");
  if (sender.balance < amt) throw new Error("Insufficient balance.");

  // Receiver
  const receiver = await findAccount(toAccountNumber);
  if (!receiver) throw new Error("Receiver account not found.");

  const txId = `TX${Date.now()}`;

  // Deduct sender
  await setDoc(doc(privateDb, "accounts", senderDocId), {
    ...sender,
    balance: sender.balance - amt,
  });

  // Credit receiver
  await setDoc(doc(privateDb, "accounts", receiver.docId), {
    ...receiver.data,
    balance: receiver.data.balance + amt,
  });

  // Save transaction
  await setDoc(doc(privateDb, "transactions", txId), {
    from:      sender.accountNumber,
    to:        toAccountNumber,
    amount:    amt,
    type:      "intra",
    status:    "completed",
    createdAt: new Date(),
  });

  return { txId, newBalance: sender.balance - amt };
};

/** Interbank transfer (writes to hub) */
export const interbankTransfer = async (senderUid, toAccountNumber, amount) => {
  const amt = Number(amount);
  if (!amt || amt <= 0) throw new Error("Enter a valid amount.");

  // Sender account
  const senderSnap = await getDocs(
    query(collection(privateDb, "accounts"), where("userId", "==", senderUid))
  );
  if (senderSnap.empty) throw new Error("Sender account not found.");

  const senderDocId = senderSnap.docs[0].id;
  const sender = senderSnap.docs[0].data();

  if (sender.balance < amt) throw new Error("Insufficient balance.");

  const hubId = `HUB${Date.now()}`;

  // Deduct sender balance
  await setDoc(doc(privateDb, "accounts", senderDocId), {
    ...sender,
    balance: sender.balance - amt,
  });

  // Write to hub
  await setDoc(doc(hubDb, "transfers", hubId), {
    fromBank:  BANK_NAME,
    fromAccount: sender.accountNumber,
    toAccount: toAccountNumber,
    amount:    amt,
    status:    "pending",
    createdAt: new Date(),
  });

  // Local transaction record
  await setDoc(doc(privateDb, "transactions", hubId), {
    from:      sender.accountNumber,
    to:        toAccountNumber,
    amount:    amt,
    type:      "inter",
    status:    "pending",
    createdAt: new Date(),
  });

  return { hubId, newBalance: sender.balance - amt };
};

/** Decide transfer type and execute */
export const handleTransfer = async (senderUid, toAccountNumber, amount) => {
  const prefix = toAccountNumber.slice(0, OWN_PREFIX.length).toUpperCase();
  if (prefix === OWN_PREFIX.toUpperCase()) {
    return intraTransfer(senderUid, toAccountNumber, amount);
  } else {
    return interbankTransfer(senderUid, toAccountNumber, amount);
  }
};
