# 🏦 AS Bank Management System

A full-stack banking simulation built using **React + Firebase**, supporting **Admin and Customer roles**, account approval workflows, and **intra & inter-bank transfers via a hub system**.

---

## 🚀 Features

### 👤 Customer
- Create account (pending admin approval)
- View account details & balance
- Transfer money:
  - 🏦 Intra-bank (same bank)
  - 🌐 Inter-bank (via hub)
- View transaction history

---

### 🛠️ Admin
- Approve customer accounts
- Automatically create bank accounts
- View all users
- View all transactions

---

### 🌐 Interbank System
- Uses **shared Firebase HUB**
- Transfers go to `hubDb`
- Listener processes and completes transactions

---

## 🧱 Tech Stack

- ⚛️ React (Frontend)
- 🔥 Firebase Auth
- 🔥 Firestore (Private DB + Hub DB)
- 💅 CSS (Custom styling)

---

## 📁 Folder Structure
AS-Bank/
│
├── src/
│ ├── components/
│ │ └── TransferForm.jsx
│ │
│ ├── firebase/
│ │ ├── firebaseHub.js
│ │ └── firebasePrivate.js
│ │
│ ├── pages/
│ │ ├── admin/
│ │ │ └── AdminDashboard.jsx
│ │ │
│ │ ├── auth/
│ │ │ ├── Login.jsx
│ │ │ └── Signup.jsx
│ │ │
│ │ └── customer/
│ │ └── CustomerDashboard.jsx
│ │
│ ├── services/
│ │ ├── authService.js
│ │ ├── transferService.js
│ │ ├── hubListener.js
│ │ └── listenerService.js
│ │
│ ├── styles/
│ │ ├── auth.css
│ │ ├── dashboard.css
│ │ ├── transfer.css
│ │ └── globals.css
│ │
│ ├── App.jsx
│ ├── main.jsx
│ └── index.css
│
├── .env
├── package.json
└── README.md

---

## ⚙️ Setup Instructions

### 1️⃣ Install dependencies

```bash
npm install
```
## ⚙️ Setup Instructions

### 2️⃣ Setup Firebase

Create **two Firebase projects**:

#### 🔹 Private DB (your bank)
- Enable **Authentication → Email/Password**
- Create Firestore collections:
  - `users`
  - `accounts`
  - `transactions`

#### 🔹 Hub DB (shared system)
- Create Firestore collections:
  - `transfers`
  - `banks`

---

### 3️⃣ Add `.env`

```env
# PRIVATE
VITE_API_KEY=xxx
VITE_AUTH_DOMAIN=xxx
VITE_PROJECT_ID=xxx

# HUB
VITE_HUB_API_KEY=xxx
VITE_HUB_AUTH_DOMAIN=xxx
VITE_HUB_PROJECT_ID=xxx

# BANK CONFIG
VITE_IFSC_PREFIX=ASBK
VITE_BANK_NAME=AS Bank