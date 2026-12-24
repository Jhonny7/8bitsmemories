import { createRoot } from "react-dom/client";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import "./i18n";
import App from "./App";
import "./styles.scss";

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {
      scope: import.meta.env.BASE_URL
    });
  });
}

const theme = createTheme({
  palette: { mode: "light", primary: { main: "#176b67" }, background: { paper: "#fff7df", default: "#e7f1e8" } },
  typography: { fontFamily: '"Plop Mono", "Trebuchet MS", sans-serif' },
  shape: { borderRadius: 10 }
});

createRoot(document.getElementById("root")!).render(<ThemeProvider theme={theme}><App /></ThemeProvider>);
