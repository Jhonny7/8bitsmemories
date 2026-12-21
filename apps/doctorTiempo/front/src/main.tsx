import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { ScreenOrientation } from "@capacitor/screen-orientation";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import App from "./App";
import { AppProvider } from "./context/AppContext";
import i18n from "./i18n";
import "./styles.scss";

document.title = i18n.t("app.title");

if (Capacitor.isNativePlatform()) {
  void ScreenOrientation.lock({ orientation: "landscape" }).catch(() => undefined);
}

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#e8a33d" },
    secondary: { main: "#6ec6d8" },
    background: { default: "#070c12", paper: "#0b1620" },
  },
  shape: { borderRadius: 14 },
  typography: { fontFamily: "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace" },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppProvider>
        <App />
      </AppProvider>
    </ThemeProvider>
  </StrictMode>,
);
