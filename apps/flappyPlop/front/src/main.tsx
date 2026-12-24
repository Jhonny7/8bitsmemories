import { createRoot } from "react-dom/client";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import "./i18n";
import App from "./App";
import "./styles.scss";

const theme = createTheme({
  palette: { mode: "light", primary: { main: "#176b67" }, background: { paper: "#fff7df", default: "#e7f1e8" } },
  typography: { fontFamily: '"Plop Mono", "Trebuchet MS", sans-serif' },
  shape: { borderRadius: 10 }
});

createRoot(document.getElementById("root")!).render(<ThemeProvider theme={theme}><App /></ThemeProvider>);
