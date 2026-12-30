import { useTranslation } from "react-i18next";
import { BIRDS, SCENARIOS } from "../../../shared";
import { useGame } from "../context/GameContext";
import { GameIcon } from "../components/GameIcon";
import { PixelBird } from "../components/PixelBird";
import { WorldArt } from "../components/WorldArt";

const NAV_ITEMS = [
  ["birds", "flutter_dash"],
  ["upgrades", "construction"],
  ["world", "public"],
  ["ranking", "leaderboard"],
  ["achievements", "emoji_events"],
  ["settings", "tune"]
] as const;

export function MenuView() {
  const game = useGame();
  const { t } = useTranslation();
  const bird = BIRDS.find((entry) => entry.id === game.selectedBird)!;
  const world = SCENARIOS.find((entry) => entry.id === game.selectedWorld)!;
  const experience = game.profile?.experience ?? game.campaign.experience;
  const level = game.profile?.level ?? game.campaignLevel;
  const experienceInLevel = experience % 250;

  return <div className={`menu-screen-shell ${game.nativePlatform ? "menu-screen-shell-native-ads" : ""}`}>
    <main className="menu-screen">
    <header className="topbar">
      <div className="brand"><img src={`${import.meta.env.BASE_URL}art/icon.png`} alt="" /><span><strong>{t("app.logo")}</strong><small>{t("app.subtitle")}</small></span></div>
      <div className="topbar-actions">
        <span className={`connection-state ${game.connection ? "connected" : ""}`} role="status"><i />{t(game.offline ? "common.offline" : game.session ? game.connection ? "common.online" : "common.connecting" : "common.guest")}</span>
        <button className="profile-chip" aria-label={t("menu.profile")} onClick={() => game.openSheet("profile")}><GameIcon name="person" /><span>{game.profile?.alias || game.session?.player.alias || game.session?.player.username || t("common.guest")}</span></button>
      </div>
    </header>
    <div className="menu-content">
      <div className="page-heading"><div><p className="eyebrow">{t("app.slogan")}</p><h1>{t("menu.selected")}</h1></div><span className="time-badge"><GameIcon name="timer" />{t("menu.time")}</span></div>
      <div className="flight-layout">
        <section className="flight-board" aria-label={t("menu.selected")}>
          <div className="flight-panorama"><WorldArt id={world.id} /><div className="flight-cloud cloud-one" /><div className="flight-cloud cloud-two" /><div className="selected-bird"><PixelBird id={bird.id} large /></div><span className="postcard-stamp"><GameIcon name="public" />{t(world.nameKey)}</span><span className="flight-caption">{t("menu.subtitle")}</span></div>
          <div className="flight-selections">
            <button onClick={() => game.openSheet("birds")}><PixelBird id={bird.id} /><span><small>{t("menu.birds")}</small><strong>{t(bird.nameKey)}</strong></span><GameIcon name="expand_more" /></button>
            <button onClick={() => game.openSheet("world")}><GameIcon name="travel_explore" /><span><small>{t("menu.world")}</small><strong>{t(world.nameKey)}</strong></span><GameIcon name="expand_more" /></button>
          </div>
          <div className="play-actions">
            <button className="button button-primary online-button" onClick={() => void game.startOnline()} disabled={game.busy || Boolean(game.session && !game.connection)}><GameIcon name="sports_esports" />{t("menu.online")}<GameIcon name="arrow_forward" /></button>
            <div className="secondary-actions"><button className="button button-secondary" onClick={game.startPractice}><GameIcon name="flight" />{t("menu.campaign")}</button><button className="button button-secondary" onClick={() => game.openSheet("private")}><GameIcon name="group_add" />{t("menu.private")}</button></div>
          </div>
          <p className="flight-rule">{t("menu.rule")}</p>
        </section>
        <aside className="league-panel">
          <div className="league-stat">
            <div className="rating-summary">
              <GameIcon name="military_tech" />
              <span>{t("stats.rating")}</span>
              <strong>{game.profile?.rating ?? 1000}</strong>
              <small>{t("common.level", { level })}</small>
            </div>
            <div className="level-progress">
              <div><span>{t("stats.xp")}</span><strong>{experienceInLevel} / 250</strong></div>
              <div className="level-progress-track"><span style={{ width: `${experienceInLevel / 2.5}%` }} /></div>
            </div>
          </div>
          <nav className="menu-nav" aria-label={t("app.title")}>{NAV_ITEMS.map(([name, icon]) => <button key={name} onClick={() => game.openSheet(name)}><GameIcon name={icon} /><span>{t(`menu.${name}`)}</span><GameIcon name="chevron_right" /></button>)}</nav>
          <p className="unlock-note"><GameIcon name="lock_open" />{t("menu.unlock")}</p>
        </aside>
      </div>
      <div className="tour-heading"><h2>{t("menu.world")}</h2><button className="text-button" onClick={() => game.openSheet("world")}>{t("common.all")}<GameIcon name="arrow_forward" /></button></div>
      <div className="tour-strip">{SCENARIOS.slice(0, 5).map((scenario) => {
        const unlocked = scenario.id === SCENARIOS[0].id || Boolean(game.profile?.unlockedScenarios.includes(scenario.id) || game.campaignWorlds.includes(scenario.id));
        return <button key={scenario.id} className={`tour-stop ${game.selectedWorld === scenario.id ? "tour-selected" : ""}`} onClick={() => { if (unlocked) game.selectWorld(scenario.id); else game.openSheet("world"); }}><WorldArt id={scenario.id} /><span>{t(scenario.nameKey)}{!unlocked && <GameIcon name="lock" />}</span></button>;
      })}</div>
      {game.storageError && <p role="alert" className="message message-error">{t("errors.STORAGE")}</p>}
    </div>
    </main>
    <footer className="menu-footer"><span>{t("app.studio")}</span><small>{t("menu.campaignNote")}</small><button onClick={() => game.openSheet("help")}><GameIcon name="help_outline" />{t("menu.help")}</button></footer>
  </div>;
}
