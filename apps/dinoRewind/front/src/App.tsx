import { useTranslation } from "react-i18next";
import { GameProvider, useGame } from "./context/GameContext";
import { CanvasHost } from "./components/CanvasHost";
import { GameDrawer } from "./components/GameDrawer";
import { MenuView } from "./views/MenuView";
import { GameView } from "./views/GameView";
import { GameIcon } from "./components/GameIcon";

function GameShell() {
  const game = useGame();
  const { t } = useTranslation();
  return <div className={`game-shell screen-${game.screen}`}>
    <CanvasHost />
    {game.screen === "boot" && <div className="boot-status" role="status">{t("app.loading")}</div>}
    {game.screen === "title" && <main className="title-screen"><div className="title-top"><span className="studio-badge">{t("intro.studio")}</span></div><div className="title-wordmark"><p>{t("app.eyebrow")}</p><h1><span>{t("app.title")}</span></h1><h2>{t("app.subtitle")}</h2></div><button className="press-start" onClick={game.enter}><GameIcon name="play_arrow" />{t("app.start")}<GameIcon name="play_arrow" /></button><footer className="title-footer"><span>{t("menu.missions")}</span><button className="icon-button" onClick={() => game.openSheet("settings")} aria-label={t("menu.settings")}><GameIcon name="tune" /></button></footer></main>}
    {game.screen === "menu" && <MenuView />}
    {game.screen === "playing" && <GameView />}
    <GameDrawer />
  </div>;
}

export default function App() {
  return <GameProvider><GameShell /></GameProvider>;
}
