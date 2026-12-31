import { useEffect, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { AppPresenter, type Screen } from "../presenters/AppPresenter";
import { EditorPresenter } from "../editor/EditorPresenter";
import { EditorView } from "../editor/EditorView";
import { AdventureView, LevelsView, WorldsView } from "./AdventureView";
import { DrawersView } from "./DrawersView";
import { GameView } from "./GameView";
import { ArtIcon } from "../components/Art";
import { Button, IconButton, UiIcon } from "../components/UI";
import { totalStars } from "../models/storage";
import { usePwaInstall } from "../hooks/usePwaInstall";

export function AppView({
  presenter,
  editor,
}: {
  presenter: AppPresenter;
  editor: EditorPresenter;
}) {
  const { t } = useTranslation();
  const state = useSyncExternalStore(presenter.subscribe, presenter.snapshot);
  const pwaInstall = usePwaInstall();
  useEffect(() => presenter.bindInputs(), [presenter]);
  const navigation: { screen: Screen; icon: string }[] = [
    { screen: "home", icon: "explore" },
    { screen: "worlds", icon: "public" },
    { screen: "editor", icon: "construction" },
  ];
  const navigate = (screen: Screen) => {
    editor.cancel();
    presenter.navigate(screen);
  };
  return (
    <div
      className={`app-shell ${state.screen === "game" ? "is-playing" : ""}`}
      onPointerDownCapture={() => presenter.gesture()}
    >
      <div className="main-shell">
        {state.screen !== "game" && (
          <header className="topbar">
            <button
              className="brand"
              onClick={() => navigate("home")}
              aria-label={t("appName")}
            >
              <ArtIcon kind="mouse" size={57} />
              <span>
                <strong>{t("appName")}</strong>
                <small>{t("tagline")}</small>
              </span>
            </button>
            <nav className="game-menu" aria-label={t("nav.home")}>
              {navigation.map((item) => (
                <button
                  key={item.screen}
                  className={
                    state.screen === item.screen ||
                    (item.screen === "worlds" && state.screen === "levels")
                      ? "active"
                      : ""
                  }
                  onClick={() => navigate(item.screen)}
                >
                  <UiIcon name={item.icon} />
                  <span>{t(`nav.${item.screen}`)}</span>
                </button>
              ))}
            </nav>
            <div className="topbar-actions">
              <span className="topbar-stars">
                <UiIcon name="star" />
                {totalStars(state.progress)}
              </span>
              <IconButton
                icon={
                  state.progress.settings.muted ? "volume_off" : "volume_up"
                }
                label={t("settings.muted")}
                aria-pressed={state.progress.settings.muted}
                onClick={() =>
                  presenter.settings({ muted: !state.progress.settings.muted })
                }
              />
              <IconButton
                icon="tune"
                label={t("nav.settings")}
                onClick={() => presenter.showDrawer("settings")}
              />
              {!pwaInstall.installed && <Button className="pwa-install-button" icon="download" onClick={() => void pwaInstall.install()}>{t("pwa.install")}</Button>}
            </div>
          </header>
        )}
        {pwaInstall.showHelp && state.screen !== "game" && <p className="pwa-install-help" role="status">{t("pwa.help")}</p>}
        {state.saveWarning && (
          <div className="save-warning" role="alert">
            <UiIcon name="warning_amber" />
            {t("errors.storage")}
          </div>
        )}
        <main
          className={`main-content ${state.screen === "game" ? "game-content" : ""}`}
        >
          {state.loading && !state.catalog.length ? (
            <div className="loading-state" role="status">
              <ArtIcon kind="mouse" size={130} />
              <p>{t("common.loading")}</p>
            </div>
          ) : state.error ? (
            <div className="error-state" role="alert">
              <ArtIcon kind="mouse" size={110} />
              <p>{t(state.error)}</p>
              <Button
                variant="primary"
                icon="refresh"
                onClick={() =>
                  state.catalog.length
                    ? presenter.play()
                    : presenter.initialize()
                }
              >
                {t("common.retry")}
              </Button>
            </div>
          ) : (
            <>
              {state.screen === "home" && (
                <AdventureView presenter={presenter} state={state} />
              )}
              {state.screen === "worlds" && (
                <WorldsView presenter={presenter} state={state} />
              )}
              {state.screen === "levels" && (
                <LevelsView presenter={presenter} state={state} />
              )}
              {state.screen === "game" && (
                <GameView presenter={presenter} state={state} />
              )}
              {state.screen === "editor" && (
                <EditorView presenter={editor} catalog={state.catalog} />
              )}
            </>
          )}
        </main>
        {state.screen !== "game" && (
          <footer className="menu-footer">
            <span>{t("home.unlimited")}</span>
            <Button
              variant="ghost"
              icon="info"
              onClick={() => presenter.showDrawer("credits")}
            >
              {t("nav.credits")}
            </Button>
          </footer>
        )}
        {state.screen !== "game" && (
          <nav className="mobile-nav" aria-label={t("nav.home")}>
            {navigation.map((item) => (
              <button
                key={item.screen}
                className={state.screen === item.screen ? "active" : ""}
                onClick={() => navigate(item.screen)}
              >
                <UiIcon name={item.icon} />
                <span>{t(`nav.${item.screen}`)}</span>
              </button>
            ))}
          </nav>
        )}
      </div>
      <DrawersView presenter={presenter} state={state} />
    </div>
  );
}
