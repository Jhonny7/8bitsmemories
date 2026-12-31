import { useTranslation } from "react-i18next";
import { useGame } from "../context/GameContext";
import { MISSIONS, WORLDS, isUnlocked, progressForMission, worldById } from "../game/catalog";
import { GameIcon } from "../components/GameIcon";
import { WorldBackdrop } from "../components/WorldBackdrop";
import { formatCycleTime } from "../models/temporalCycle";
import type { usePwaInstall } from "../hooks/usePwaInstall";
import { GameIcon as InstallIcon } from "../components/GameIcon";

type PwaInstall = ReturnType<typeof usePwaInstall>;

export function MenuView({ pwaInstall }: { pwaInstall: PwaInstall }) {
  const game = useGame();
  const { t } = useTranslation();
  const difficulty = game.profile.preferences.difficulty;
  const { completed, stars, fossils } = game.metrics;
  const world = worldById(game.nextMission.world)!;
  const nearbyWorlds = WORLDS.slice(Math.max(0, Math.min(world.id - 1, WORLDS.length - 4)), Math.max(4, world.id + 3));

  return <main className="menu-screen">
    <header className="topbar">
      <button className="brand" onClick={game.menu} aria-label={t("app.title")}>
        <span className="brand-mark"><GameIcon name="history" /></span>
        <span><strong>{t("app.title")}</strong><small>{t("app.subtitle")}</small></span>
      </button>
      <div className="topbar-actions">
        <span className={`sync-state sync-${game.sync}`} role="status"><span />{t(`sync.${game.sync}`)}</span>
        {game.sync === "offline" && <button className="icon-button" onClick={game.retrySync} aria-label={t("app.retry")}><GameIcon name="sync" /></button>}
        {!pwaInstall.installed && <span className="pwa-install-action"><button className="pwa-install-button" onClick={() => void pwaInstall.install()}><InstallIcon name="download" />{t("pwa.install")}</button>{pwaInstall.showHelp && <small role="status">{t("pwa.help")}</small>}</span>}
        <button className="traveler-button" onClick={() => game.openSheet("profile")}><GameIcon name="person" /><span>{game.profile.account?.alias || t("app.guest")}</span></button>
      </div>
    </header>
    <div className="menu-layout">
      <nav className="side-nav" aria-label={t("app.title")}>
        <button className="nav-item active" onClick={() => game.openSheet("missions")}><GameIcon name="explore" /><span>{t("menu.campaign")}</span><GameIcon name="chevron_right" /></button>
        <button className="nav-item" onClick={() => game.openSheet("museum")}><GameIcon name="pets" /><span>{t("menu.museum")}</span></button>
        <div className="nav-divider" />
        <button className="nav-item" onClick={() => game.openSheet("settings")}><GameIcon name="tune" /><span>{t("menu.settings")}</span></button>
        <button className="nav-item" onClick={() => game.openSheet("maker")}><GameIcon name="build" /><span>{t("maker.title")}</span></button>
        <button className="nav-item" onClick={() => game.openSheet("help")}><GameIcon name="help_outline" /><span>{t("menu.help")}</span></button>
        <div className="nav-footer"><span className="pixel-spark" /><span>{t("menu.saved")}</span></div>
      </nav>
      <section className="expedition-content">
        <div className="page-heading"><div><p className="eyebrow">{t("app.eyebrow")}</p><h1>{t("menu.title")}</h1><p className="muted">{t("menu.subtitle")}</p></div><button className="difficulty-pill" onClick={() => game.openSheet("settings")}><GameIcon name="sports_esports" />{t(`settings.${difficulty}`)}<GameIcon name="expand_more" /></button></div>
        <div className={`temporal-cycle-panel ${game.temporalCycle.remaining <= 0 ? "expired" : ""}`} role="status">
          <GameIcon name="hourglass_bottom" />
          <div><strong>{t("cycle.title")}</strong><span>{t("cycle.number", { number: game.temporalCycle.cycle })}</span></div>
          <strong>{formatCycleTime(game.temporalCycle.remaining)}</strong>
          {game.temporalCycle.remaining <= 0
            ? <button className="button button-primary" onClick={game.rewindCycle}>{t("cycle.rewind")}</button>
            : <small>{t("cycle.hint")}</small>}
        </div>
        <div className="journey-grid">
          <article className="continue-card" style={{ "--world-accent": world.palette.accent } as React.CSSProperties}>
            <div className="period-art"><WorldBackdrop worldKey={world.key} /><span className="period-chip">{t(world.eraKey)}</span><div className="art-coordinate">{t(world.ageKey)}</div></div>
            <div className="continue-copy"><p className="eyebrow">{t("app.chapter", { number: world.id })}</p><h2>{t(world.nameKey)}</h2><p>{t(game.nextMission.nameKey)}</p><button className="button button-primary" disabled={game.temporalCycle.remaining <= 0} onClick={() => game.start(game.nextMission.id)}><GameIcon name="play_arrow" />{t("menu.continue")}<span className="button-key">{String(game.nextMission.id).padStart(2, "0")}</span></button></div>
          </article>
          <article className="progress-card"><div className="section-label"><GameIcon name="flag" /><span>{t("menu.campaign")}</span><span className="progress-fraction">{completed}<small> / 16</small></span></div><div className="progress-track"><span style={{ width: `${completed / 16 * 100}%` }} /></div><div className="stat-pair"><div><GameIcon name="star" /><strong>{stars}<small> / 48</small></strong><span>{t("menu.stars")}</span></div><div><GameIcon name="pets" /><strong>{fossils}</strong><span>{t("menu.fossils")}</span></div></div><div className="timeline-dots">{WORLDS.map((period) => <span key={period.id} className={period.id < world.id ? "done" : period.id === world.id ? "current" : ""} />)}</div><button className="text-button" onClick={() => game.openSheet("missions")}>{t("campaign.title")}<GameIcon name="arrow_forward" /></button></article>
        </div>
        <div className="section-heading"><div><h2>{t("campaign.title")}</h2><p>{t("menu.missions")}</p></div><button className="text-button" onClick={() => game.openSheet("missions")} aria-label={t("menu.campaign")}><GameIcon name="grid_view" /></button></div>
        <div className="world-preview-grid">{nearbyWorlds.map((period) => {
          const missions = MISSIONS.filter((entry) => entry.world === period.id);
          const cleared = missions.filter((entry) => progressForMission(game.profile.progress, entry.id)?.[difficulty]?.stars).length;
          const unlocked = isUnlocked(game.profile.progress, period.firstMission, difficulty);
          return <button key={period.id} className={`world-preview ${!unlocked ? "world-locked" : ""}`} onClick={() => game.openSheet("missions")}><div className="mini-landscape"><WorldBackdrop worldKey={period.key} /><span className="world-number">{String(period.id).padStart(2, "0")}</span>{!unlocked && <span className="world-lock"><GameIcon name="lock" /></span>}</div><div className="world-card-copy"><strong>{t(period.nameKey)}</strong><span>{t(period.ageKey)}<small>{cleared} / {period.count}</small></span></div></button>;
        })}</div>
        {game.storageError && <p className="error-message" role="alert">{t("error.storage")}</p>}
      </section>
    </div>
    <footer className="menu-footer"><span>{t("app.title")}</span><span>{t("intro.studio")}</span><button onClick={() => game.openSheet("help")}>{t("menu.help")}<GameIcon name="north_east" /></button></footer>
  </main>;
}
