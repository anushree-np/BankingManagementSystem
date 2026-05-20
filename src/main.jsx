import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/globals.css";
import "./index.css";
import App from "./App.jsx";
import { startHubListener } from "./services/hubListener";

// 🔥 Prevent duplicate listener
let hubStarted = false;

if (!hubStarted) {
  startHubListener();
  hubStarted = true;
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);