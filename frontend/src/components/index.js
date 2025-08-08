// index.js
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";            // ✅ Make sure App is default exported
import "./index.css";              // Optional: your styles

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
