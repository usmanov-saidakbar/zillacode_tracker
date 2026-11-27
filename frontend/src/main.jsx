import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "@material-tailwind/react";
import "../public/css/tailwind.css";
import "../public/css/dark.css";
import { ThemeModeProvider } from "@/theme/theme-context";

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <ThemeModeProvider>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </ThemeModeProvider>
  </BrowserRouter>,
);
