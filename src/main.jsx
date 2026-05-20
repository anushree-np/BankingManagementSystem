import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/globals.css";
import "./index.css";
import App from "./App.jsx";
import { startHubListener } from "./services/hubListener";

// Start listening for interbank transfers from hub
startHubListener();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
