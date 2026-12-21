import { createRoot } from "react-dom/client";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import "./i18n";
import App from "./App";
import "./styles.scss";

const theme = createTheme({
  palette: { mode: "dark", primary: { main: "#f7cb68" }, background: { paper: "#102c35", default: "#071d28" } },
  typography: { fontFamily: '"Dino Sans", "Trebuchet MS", sans-serif' },
  shape: { borderRadius: 16 }
});

if (import.meta.env.DEV && "serviceWorker" in navigator) {
  void navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) void registration.unregister();
  });
  if ("caches" in window) {
    void caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key))));
  }
}

createRoot(document.getElementById("root")!).render(<ThemeProvider theme={theme}><App /></ThemeProvider>);
