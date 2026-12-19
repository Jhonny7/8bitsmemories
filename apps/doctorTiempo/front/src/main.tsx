import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import App from "./App";
import { AppProvider } from "./context/AppContext";
import "./i18n";
import { applyFontScale, loadPreferences } from "./services/preferences";
import "./styles.scss";

const initialPreferences = loadPreferences();
applyFontScale(initialPreferences.fontScale);
document.documentElement.lang = initialPreferences.language;

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#176b65" },
    secondary: { main: "#e77d48" },
    background: { default: "#f4f7f9", paper: "#ffffff" },
  },
  shape: { borderRadius: 14 },
  typography: { fontFamily: "Inter, system-ui, sans-serif" },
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
