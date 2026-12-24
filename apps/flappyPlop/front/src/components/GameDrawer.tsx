import SwipeableDrawer from "@mui/material/SwipeableDrawer";
import { useTranslation } from "react-i18next";
import { useGame } from "../context/GameContext";
import { GameIcon } from "./GameIcon";
import { BirdView, WorldView, UpgradeView, AchievementView } from "../views/CollectionViews";
import { ProfileView, PreferencesView, DeleteView } from "../views/ProfileViews";
import { OnlineEntryView, PrivateView, QueueView, RankingView, ResultView } from "../views/OnlineViews";

const TITLES = {
  birds: "birds.title", upgrades: "upgrades.title", world: "world.title", ranking: "ranking.title", achievements: "achievements.title", profile: "profile.title",
  settings: "settings.title", online: "menu.online", private: "private.title", queue: "queue.title", results: "results.title", delete: "profile.delete", help: "help.title", pause: "game.paused", reward: "upgrades.watch"
};

export function GameDrawer() {
  const game = useGame();
  const { t, i18n } = useTranslation();
  const sheet = game.sheet;
  const message = game.message && i18n.exists(game.message) ? t(game.message) : game.message ? t("errors.generic") : "";
  return <SwipeableDrawer anchor="bottom" open={sheet !== null} onClose={() => { if (sheet === "queue") void game.cancelQueue(); else game.closeSheet(); }} onOpen={() => undefined} disableSwipeToOpen disableDiscovery disableBackdropTransition PaperProps={{ className: `game-drawer ${sheet === "birds" || sheet === "world" || sheet === "ranking" ? "drawer-wide" : ""}`, role: "dialog", "aria-modal": true, "aria-labelledby": "drawer-title" }}>
    <div className="drawer-grip" />
    <header className="drawer-header"><h2 id="drawer-title">{sheet ? t(TITLES[sheet]) : ""}</h2><button className="icon-button" disabled={game.busy} onClick={() => { if (sheet === "queue") void game.cancelQueue(); else game.closeSheet(); }} aria-label={t("common.close")}><GameIcon name="close" /></button></header>
    <div className="drawer-body">
      {message && <p className={`message ${game.message.startsWith("errors.") ? "message-error" : "message-success"}`} role="status">{message}</p>}
      {sheet === "birds" && <BirdView />}
      {sheet === "world" && <WorldView />}
      {sheet === "upgrades" && <UpgradeView />}
      {sheet === "achievements" && <AchievementView />}
      {sheet === "profile" && <ProfileView />}
      {sheet === "settings" && <PreferencesView />}
      {sheet === "delete" && <DeleteView />}
      {sheet === "private" && <PrivateView />}
      {sheet === "online" && <OnlineEntryView />}
      {sheet === "queue" && <QueueView />}
      {sheet === "ranking" && <RankingView />}
      {sheet === "results" && <ResultView />}
      {sheet === "help" && <div className="help-copy">{["story", "flight", "food", "aim", "win", "progress", "mobile"].map((key, index) => <section key={key}><span>{String(index + 1).padStart(2, "0")}</span><p>{t(`help.${key}`)}</p></section>)}</div>}
      {sheet === "pause" && <><p className="drawer-intro">{t(game.mode === "online" ? "game.leaveWarning" : "menu.campaignNote")}</p><PreferencesView /><div className="sheet-actions"><button className="button button-primary" onClick={game.closeSheet}>{t("game.resume")}</button><button className="button button-danger" onClick={game.menu}>{t("game.leave")}</button></div></>}
      {sheet === "reward" && <><p className="drawer-intro">{t(game.rewardConfig.mode === "test" ? "upgrades.testDescription" : game.rewardConfig.mode === "admob" ? game.canWatchReward ? "upgrades.adDescription" : "upgrades.nativeOnly" : "upgrades.unavailable")}</p>{game.rewardConfig.mode === "test" && <p className="test-warning">{t("upgrades.test")}</p>}<div className="sheet-actions"><button className="button button-secondary" disabled={game.busy} onClick={game.closeSheet}>{t("common.cancel")}</button>{game.rewardConfig.available && game.rewardConfig.mode === "test" && <button className="button button-primary" disabled={game.busy} onClick={() => void game.completeTestReward()}>{t(game.busy ? "common.loading" : "upgrades.testConfirm")}</button>}{game.rewardConfig.available && game.rewardConfig.mode === "admob" && <button className="button button-primary" disabled={game.busy || !game.canWatchReward} onClick={() => void game.watchReward()}>{t(game.busy ? "common.loading" : "upgrades.watch")}</button>}</div>{game.message === "upgrades.pending" && <button className="button button-secondary" disabled={game.busy} onClick={game.retryProfile}>{t("common.retry")}</button>}</>}
    </div>
  </SwipeableDrawer>;
}
