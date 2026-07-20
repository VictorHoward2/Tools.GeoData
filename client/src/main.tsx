import "../global";
import "styles/index.scss";
// import React from "react";
import ReactDOM from "react-dom/client";
import App from "./app/App.tsx";
import "./config/i18n";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <App />
  // <React.StrictMode>
  //   <App />
  // </React.StrictMode>
);
