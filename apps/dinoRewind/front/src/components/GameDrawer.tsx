import SwipeableDrawer from "@mui/material/SwipeableDrawer";
import { useTranslation } from "react-i18next";
import { useGame } from "../context/GameContext";
import { GameIcon } from "./GameIcon";
import { CampaignView, MuseumView, SettingsView, ProfileView, HelpView, PauseView, ResultView, DeleteView } from "../views/DrawerViews";
import { MakerView } from "../views/MakerView";
import { StoryView } from "../views/StoryView";

export function GameDrawer() {
  const game = useGame();
  const { t } = useTranslation();
  const titles = {
    missions: "campaign.title", museum: "museum.title", settings: "menu.settings", profile: "menu.profile",
    help: "menu.help", pause: "game.paused", result: game.result?.won ? "result.win" : "result.lose",
    delete: game.profile.account ? "profile.delete" : "profile.clear", maker: "maker.title",
    story: game.story?.worldId === null ? "dialogue.title" : "dialogue.worldTitle"
  };
  return <SwipeableDrawer
    anchor="bottom"
    open={game.sheet !== null}
    onClose={game.closeSheet}
    onOpen={() => undefined}
    disableSwipeToOpen
    disableDiscovery
    PaperProps={{ className: `game-drawer ${game.sheet === "missions" || game.sheet === "museum" || game.sheet === "maker" ? "drawer-wide" : ""} ${game.sheet === "story" ? "story-drawer" : ""}`, role: "dialog", "aria-modal": true, "aria-labelledby": "drawer-title" }}
  >
    {game.sheet !== "story" && <div className="drawer-grip" />}
    <header className="drawer-header">
      <h2 id="drawer-title">{game.sheet && t(titles[game.sheet])}</h2>
      {game.sheet === "story"
        ? <button className="story-skip-button" onClick={game.skipStory}>{t("dialogue.skip")}</button>
        : <button className="icon-button" onClick={game.closeSheet} disabled={game.busy} aria-label={t("app.close")}><GameIcon name="close" /></button>}
    </header>
    <div className="drawer-body">
      {game.sheet === "missions" && <CampaignView />}
      {game.sheet === "museum" && <MuseumView />}
      {game.sheet === "settings" && <SettingsView />}
      {game.sheet === "profile" && <ProfileView />}
      {game.sheet === "help" && <HelpView />}
      {game.sheet === "pause" && <PauseView />}
      {game.sheet === "result" && <ResultView />}
      {game.sheet === "delete" && <DeleteView />}
      {game.sheet === "maker" && <MakerView />}
      {game.sheet === "story" && <StoryView />}
    </div>
  </SwipeableDrawer>;
}
