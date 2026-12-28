import { Component, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { Capacitor } from "@capacitor/core";
import i18n from "./i18n";
import { AppPresenter } from "./presenters/AppPresenter";
import { EditorPresenter } from "./editor/EditorPresenter";
import { AppView } from "./views/AppView";
import "./styles.scss";

class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {}
  render() {
    if (this.state.failed)
      return (
        <div className="error-state" role="alert">
          <p>{i18n.t("errors.unexpected")}</p>
          <button
            className="button button-primary"
            onClick={() => window.location.reload()}
          >
            {i18n.t("errors.reload")}
          </button>
        </div>
      );
    return this.props.children;
  }
}

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#f3cb79" },
    background: { paper: "#252137" },
  },
  typography: { fontFamily: "system-ui, sans-serif" },
  shape: { borderRadius: 20 },
});
const presenter = new AppPresenter();
const editor = new EditorPresenter((level) =>
  presenter.startLevel(level, true),
);
createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <ThemeProvider theme={theme}>
      <AppView presenter={presenter} editor={editor} />
    </ThemeProvider>
  </ErrorBoundary>,
);
presenter.initialize();

if (
  !Capacitor.isNativePlatform() &&
  "serviceWorker" in navigator &&
  import.meta.env.PROD
) {
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register(
        `${import.meta.env.BASE_URL}sw.js`,
      );
      await navigator.serviceWorker.ready;
      presenter.readyOffline();
    } catch {
      return;
    }
  });
} else if (Capacitor.isNativePlatform()) presenter.readyOffline();
