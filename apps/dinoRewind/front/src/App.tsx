import { useTranslation } from "react-i18next";
import { GameProvider, useGame } from "./context/GameContext";
import { CanvasHost } from "./components/CanvasHost";
import { GameDrawer } from "./components/GameDrawer";
import { MenuView } from "./views/MenuView";
import { GameView } from "./views/GameView";
import { GameIcon } from "./components/GameIcon";
import { useEffect } from "react";
import { usePwaInstall } from "./hooks/usePwaInstall";

type PwaInstall = ReturnType<typeof usePwaInstall>;

function InstallButton({ install, showHelp, installed }: PwaInstall) {
  const { t } = useTranslation();
  if (installed) return null;
  return <span className="pwa-install-action"><button className="pwa-install-button" onClick={() => void install()}><GameIcon name="download" />{t("pwa.install")}</button>{showHelp && <small role="status">{t("pwa.help")}</small>}</span>;
}

function GameShell() {
  const game = useGame();
  const { t } = useTranslation();
  const pwaInstall = usePwaInstall();

  useEffect(() => {
    setTimeout(() => {
      const video: any = document.getElementById("presentation");

      if (video) {
        video.addEventListener("loadedmetadata", () => {
          video.currentTime = 3.6; // Empieza en el segundo 12
        });
      }
    }, 0);
  });

  return <div className={`game-shell screen-${game.screen}`}>
    <CanvasHost />
    {game.screen === "boot" && <div className="boot-status" role="status">{t("app.loading")}</div>}
    {(game.screen === "introVideo" || game.screen === "introVideoTransition") && <main
      className={`intro-video-screen ${game.screen === "introVideoTransition" ? "intro-video-ending" : ""}`}
      onAnimationEnd={game.completeIntroTransition}
    >
      <video
        className="intro-video"
        id="presentation"
        src={`${import.meta.env.BASE_URL}video/intro.mp4`}
        autoPlay
        playsInline
        preload="auto"
        aria-label={t("intro.videoLabel")}
        tabIndex={0}
        onClick={(event) => {
          if (event.currentTarget.paused) void event.currentTarget.play().catch(() => undefined);
        }}
        onKeyDown={(event) => {
          if ((event.key === "Enter" || event.key === " ") && event.currentTarget.paused) {
            event.preventDefault();
            void event.currentTarget.play().catch(() => undefined);
          }
        }}
        onEnded={game.finishIntroVideo}
        onError={game.finishIntroVideo}
      />
      <button className="intro-video-dismiss" onClick={game.hideIntroVideo}>{t("intro.neverShow")}</button>
    </main>}
    {(game.screen === "title" || game.screen === "introVideoTransition") && <main className="title-screen"><div className="title-top"><span className="studio-badge">{t("intro.studio")}</span><InstallButton {...pwaInstall} /></div><div className="title-wordmark"><p>{t("app.eyebrow")}</p><h1><span>{t("app.title")}</span></h1><h2>{t("app.subtitle")}</h2></div><button className="press-start" onClick={game.enter}><GameIcon name="play_arrow" />{t("app.start")}<GameIcon name="play_arrow" /></button><footer className="title-footer"><span>{t("menu.missions")}</span><button className="icon-button" onClick={() => game.openSheet("settings")} aria-label={t("menu.settings")}><GameIcon name="tune" /></button></footer></main>}
    {game.screen === "menu" && <MenuView pwaInstall={pwaInstall} />}
    {game.screen === "playing" && <GameView />}
    <GameDrawer />
  </div>;
}

export default function App() {
  return <GameProvider><GameShell /></GameProvider>;
}
