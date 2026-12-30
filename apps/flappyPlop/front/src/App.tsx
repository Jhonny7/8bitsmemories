import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { usePlopPresenter } from "./presenters/usePlopPresenter";
import { GameContext } from "./context/GameContext";
import { GameDrawer } from "./components/GameDrawer";
import { MenuView } from "./views/MenuView";
import { GameView } from "./views/GameView";
import { hideHomeBanner, showHomeBanner } from "./services/ads";

export default function App() {
  const game = usePlopPresenter();
  const { t, i18n } = useTranslation();
  const [showStudioIntro, setShowStudioIntro] = useState(true);
  useEffect(() => {
    game.activateAudio();
  }, [game.activateAudio]);

  useEffect(() => {
    if (!showStudioIntro) return;
    const timeout = window.setTimeout(() => setShowStudioIntro(false), 2600);
    return () => window.clearTimeout(timeout);
  }, [showStudioIntro]);

  useEffect(() => {
    if (showStudioIntro || game.screen !== "menu") {
      void hideHomeBanner();
      return;
    }
    void showHomeBanner();
  }, [game.screen, showStudioIntro]);

  const dismissStudioIntro = () => {
    game.activateAudio();
    setShowStudioIntro(false);
  };
  return <GameContext.Provider value={game}>
    {showStudioIntro ? <main className="studio-intro" aria-label={t("intro.studio")} onClick={dismissStudioIntro}>
      <div className="studio-intro-pixels" aria-hidden="true">{Array.from({ length: 64 }, (_, index) => <i key={index} style={{ animationDelay: `${index * 8}ms` }} />)}</div>
      <div className="studio-intro-mark"><span className="studio-intro-kicker">{t("intro.presents")}</span><h1>8<span>BIT</span>S<br />MEMORIES</h1><span className="studio-intro-line" /></div>
      <button className="studio-intro-skip" onClick={(event) => { event.stopPropagation(); dismissStudioIntro(); }}>{t("intro.skip")}</button>
    </main> : game.screen === "menu" ? <MenuView /> : <GameView />}
    {game.message && !game.sheet && <div className="toast" role="status">{t(i18n.exists(game.message) ? game.message : "errors.generic")}</div>}
    <GameDrawer />
  </GameContext.Provider>;
}
