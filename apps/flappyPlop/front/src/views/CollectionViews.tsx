import { useTranslation } from "react-i18next";
import { BIRDS, SCENARIOS, UPGRADE_STATS, upgradedStats, type UpgradeStat } from "../../../shared";
import { useGame } from "../context/GameContext";
import { GameIcon } from "../components/GameIcon";
import { PixelBird } from "../components/PixelBird";
import { WorldArt } from "../components/WorldArt";

export function BirdView() {
  const game = useGame();
  const { t } = useTranslation();
  const bird = BIRDS.find((entry) => entry.id === game.selectedBird)!;
  const current = upgradedStats(bird.id, game.profile?.upgrades[bird.id] || {});
  return <><p className="drawer-intro">{t("birds.lore")}</p><div className="aviary-grid">{BIRDS.map((entry) => {
    const unlocked = entry.id === BIRDS[0].id || Boolean(game.profile?.unlockedBirds.includes(entry.id) || game.campaignBirds.includes(entry.id));
    return <button key={entry.id} className={`bird-perch ${entry.id === bird.id ? "perch-selected" : ""} ${!unlocked ? "perch-locked" : ""}`} onClick={() => game.selectBird(entry.id)} disabled={!unlocked} aria-pressed={entry.id === bird.id}><PixelBird id={entry.id} locked={!unlocked} /><strong>{t(entry.nameKey)}</strong><span>{unlocked ? t(entry.id === bird.id ? "common.selected" : "common.select") : t("common.level", { level: entry.unlockLevel })}{!unlocked && <GameIcon name="lock" />}</span>{!unlocked && <small>{t("birds.unlock", { level: entry.unlockLevel, hits: entry.unlockHits })}</small>}</button>;
  })}</div><section className="bird-details"><div className="bird-detail-heading"><PixelBird id={bird.id} large /><div><h3>{t(bird.nameKey)}</h3><p>{t(bird.descriptionKey)}</p></div></div><div className="bird-stat-grid">{UPGRADE_STATS.map((stat) => <div key={stat}><span>{t(`stats.${stat}`)}</span><strong>{formatStat(current[stat])}</strong><meter min={0} max={stat === "flap" ? 400 : stat === "speed" ? 240 : stat === "capacity" ? 3 : 1.6} value={current[stat]} /></div>)}</div><button className="button button-primary" onClick={() => game.openSheet("upgrades")}><GameIcon name="construction" />{t("menu.upgrades")}</button></section></>;
}

function formatStat(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export function WorldView() {
  const game = useGame();
  const { t } = useTranslation();
  return <><p className="drawer-intro">{t("world.lore")}</p><div className="world-grid">{SCENARIOS.map((entry, index) => {
    const unlocked = entry.id === SCENARIOS[0].id || Boolean(game.profile?.unlockedScenarios.includes(entry.id) || game.campaignWorlds.includes(entry.id));
    return <button key={entry.id} disabled={!unlocked} aria-pressed={entry.id === game.selectedWorld} className={`world-card ${entry.id === game.selectedWorld ? "world-selected" : ""} ${!unlocked ? "world-locked" : ""}`} onClick={() => game.selectWorld(entry.id)}><div className="world-card-art"><WorldArt id={entry.id} /><span className="city-number">{String(index + 1).padStart(2, "0")}</span>{!unlocked && <span className="city-lock"><GameIcon name="lock" /></span>}</div><div className="world-card-copy"><h3>{t(entry.nameKey)}</h3><p>{t(entry.descriptionKey)}</p><small>{unlocked ? t(entry.id === game.selectedWorld ? "common.selected" : "common.select") : t("world.unlock", { level: entry.unlockLevel })}</small></div></button>;
  })}</div></>;
}

export function UpgradeView() {
  const game = useGame();
  const { t } = useTranslation();
  const bird = BIRDS.find((entry) => entry.id === game.selectedBird)!;
  const upgrades = game.profile?.upgrades[bird.id] || {};
  const current = upgradedStats(bird.id, upgrades);
  return <><div className="bird-detail-heading"><PixelBird id={bird.id} large /><div><h3>{t(bird.nameKey)}</h3><p>{t("upgrades.description")}</p></div></div>{!game.session && <button className="button button-primary" onClick={() => game.openSheet("profile")}>{t("auth.create")}</button>}<div className="upgrade-list">{UPGRADE_STATS.map((stat: UpgradeStat) => {
    const level = upgrades[stat] || 0;
    const next = upgradedStats(bird.id, { ...upgrades, [stat]: Math.min(5, level + 1) });
    return <article className="upgrade-row" key={stat}><div className="upgrade-label"><GameIcon name={stat === "capacity" || stat === "digestion" ? "restaurant" : "air"} /><div><h3>{t(`stats.${stat}`)}</h3><span>{t("birds.base")}: {formatStat(bird.stats[stat])}<i />{t("birds.final")}: {formatStat(current[stat])}</span></div></div><div className="upgrade-pips" aria-label={t("birds.upgrade")}>{Array.from({ length: 5 }, (_, index) => <span key={index} className={index < level ? "pip-filled" : ""} />)}<small>{level} / 5</small></div><span className="next-upgrade">{level < 5 ? `${t("upgrades.next")}: ${formatStat(next[stat])}` : t("upgrades.max")}</span><button className="button button-secondary" onClick={() => game.requestReward(stat)} disabled={level >= 5 || !game.session}><GameIcon name="play_circle" />{t("upgrades.watch")}</button></article>;
  })}</div><p className="drawer-intro">{t(game.rewardConfig.mode === "test" ? "upgrades.test" : game.rewardConfig.mode === "admob" ? game.canWatchReward ? "upgrades.adDescription" : "upgrades.nativeOnly" : "upgrades.unavailable")}</p></>;
}

export function AchievementView() {
  const game = useGame();
  const { t, i18n } = useTranslation();
  const achievements = ["firstMatch", "firstHit", "hundredHits", "tenWins", "comboFive", "worldTraveler"];
  const unlocked = game.profile?.achievements || [];
  const all = Array.from(new Set([...achievements, ...unlocked]));
  return <><p className="drawer-intro">{t("achievements.empty")}</p><div className="achievement-grid">{all.map((key) => <article key={key} className={`achievement-card ${unlocked.includes(key) ? "achievement-earned" : ""}`}><GameIcon name={unlocked.includes(key) ? "emoji_events" : "lock"} /><h3>{i18n.exists(`achievements.${key}`) ? t(`achievements.${key}`) : t("achievements.unlocked")}</h3><span>{t(unlocked.includes(key) ? "achievements.unlocked" : "achievements.pending")}</span></article>)}</div></>;
}
