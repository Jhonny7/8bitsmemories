import { useTranslation } from "react-i18next";
import { usePlopPresenter } from "./presenters/usePlopPresenter";
import { GameContext } from "./context/GameContext";
import { GameDrawer } from "./components/GameDrawer";
import { MenuView } from "./views/MenuView";
import { GameView } from "./views/GameView";

export default function App() {
  const game = usePlopPresenter();
  const { t, i18n } = useTranslation();
  return <GameContext.Provider value={game}>
    {game.screen === "menu" ? <MenuView /> : <GameView />}
    {game.message && !game.sheet && <div className="toast" role="status">{t(i18n.exists(game.message) ? game.message : "errors.generic")}</div>}
    <GameDrawer />
  </GameContext.Provider>;
}
