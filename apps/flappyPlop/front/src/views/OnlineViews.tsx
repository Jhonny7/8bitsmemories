import { useTranslation } from "react-i18next";
import { BIRDS, SCENARIOS } from "../../../shared";
import { useGame } from "../context/GameContext";
import { GameIcon } from "../components/GameIcon";
import { PixelBird } from "../components/PixelBird";
import type { RankingQuery } from "../models/domain";

function OnlineBirdPicker() {
  const game = useGame();
  const { t } = useTranslation();
  return <><p className="drawer-intro">{t("online.chooseBird")}</p><div className="online-aviary">{BIRDS.map((bird) => {
    const unlocked = bird.id === BIRDS[0].id || game.profile?.unlockedBirds.includes(bird.id);
    return <button className={`bird-perch ${game.selectedBird === bird.id ? "perch-selected" : ""}`} key={bird.id} disabled={!unlocked} aria-pressed={game.selectedBird === bird.id} onClick={() => game.selectBird(bird.id)}><PixelBird id={bird.id} locked={!unlocked} /><strong>{t(bird.nameKey)}</strong><span>{t(game.selectedBird === bird.id ? "common.selected" : unlocked ? "common.select" : "common.locked")}</span></button>;
  })}</div><div className="online-selection"><PixelBird id={game.selectedBird} /><strong>{t(BIRDS.find((bird) => bird.id === game.selectedBird)!.nameKey)}</strong><span>{t(SCENARIOS.find((world) => world.id === game.selectedWorld)!.nameKey)}</span><button className="text-button" onClick={() => game.openSheet("world")}>{t("menu.world")}</button></div></>;
}

export function OnlineEntryView() {
  const game = useGame();
  const { t } = useTranslation();
  return <><OnlineBirdPicker /><p className="drawer-intro">{t("menu.onlineNote")}</p><button className="button button-primary" disabled={game.busy || !game.connection} onClick={() => void game.startOnline()}><GameIcon name="sports_esports" />{t("menu.online")}</button></>;
}

export function PrivateView() {
  const game = useGame();
  const { t } = useTranslation();
  if (!game.session) return <><p className="drawer-intro">{t("private.hint")}</p><button className="button button-primary" onClick={() => game.openSheet("profile")}>{t("auth.create")}</button></>;
  return <><OnlineBirdPicker /><p className="drawer-intro">{t("private.hint")}</p>{game.roomCode ? <div className="room-invitation"><GameIcon name="group" /><strong>{game.roomCode}</strong><p>{t("private.waiting")}</p><button className="button button-secondary" onClick={game.copyRoom}><GameIcon name="content_copy" />{t("private.copy")}</button></div> : <button className="button button-primary" disabled={game.busy || !game.connection} onClick={() => void game.createRoom()}><GameIcon name="add" />{t("private.create")}</button>}<div className="section-divider" /><form onSubmit={(event) => { event.preventDefault(); void game.joinRoom(); }}><label className="field"><span>{t("private.code")}</span><input autoCapitalize="characters" maxLength={12} value={game.joinCode} onChange={(event) => game.setJoinCode(event.target.value.toUpperCase())} /></label><button type="submit" className="button button-secondary" disabled={game.busy || game.joinCode.trim().length < 4 || !game.connection}><GameIcon name="login" />{t("private.join")}</button></form></>;
}

export function QueueView() {
  const game = useGame();
  const { t } = useTranslation();
  return <div className="queue-content"><div className="queue-birds"><PixelBird id={game.selectedBird} large /><span /><PixelBird id="pigeon" large /></div><p>{t("queue.description")}</p><p className="field-hint" role="status">{t("queue.waiting")}</p><button className="button button-secondary" disabled={game.busy} onClick={() => void game.cancelQueue()}>{t("queue.cancel")}</button></div>;
}

export function RankingView() {
  const game = useGame();
  const { t } = useTranslation();
  const query = game.rankingQuery;
  const rows = game.ranking?.entries || [];
  return <>
    <div className="ranking-filters">
      <label className="field"><span>{t("menu.ranking")}</span><select value={query.kind} onChange={(event) => game.changeRanking({ kind: event.target.value as RankingQuery["kind"] })}>{["rating", "best", "wins"].map((key) => <option key={key} value={key}>{t(`ranking.${key}`)}</option>)}</select></label>
      <label className="field"><span>{t("ranking.scope")}</span><select value={query.period} onChange={(event) => game.changeRanking({ period: event.target.value as RankingQuery["period"] })}>{["all", "daily", "weekly"].map((key) => <option key={key} value={key}>{t(`ranking.${key}`)}</option>)}</select></label>
      <label className="field"><span>{t("menu.world")}</span><select value={query.scenarioId} onChange={(event) => game.changeRanking({ scenarioId: event.target.value })}><option value="">{t("common.all")}</option>{SCENARIOS.map((entry) => <option key={entry.id} value={entry.id}>{t(entry.nameKey)}</option>)}</select></label>
      <label className="field"><span>{t("menu.birds")}</span><select value={query.birdId} onChange={(event) => game.changeRanking({ birdId: event.target.value })}><option value="">{t("common.all")}</option>{BIRDS.map((entry) => <option key={entry.id} value={entry.id}>{t(entry.nameKey)}</option>)}</select></label>
    </div>
    {game.rankingLoading ? <p className="empty-state" role="status">{t("common.loading")}</p> : game.rankingError ? <div className="empty-state"><p>{t("ranking.error")}</p><button className="button button-secondary" onClick={game.retryRanking}>{t("common.retry")}</button></div> : rows.length === 0 ? <p className="empty-state">{t("ranking.empty")}</p> : <div className="ranking-table-wrap"><table className="ranking-table"><thead><tr><th>{t("ranking.position")}</th><th>{t("ranking.player")}</th><th>{t("ranking.value")}</th><th>{t("stats.wins")}</th><th>{t("stats.matches")}</th></tr></thead><tbody>{rows.map((row) => <tr key={row.playerId} className={row.playerId === game.session?.player.id ? "ranking-self" : ""}><td>{row.position}</td><td><div className="ranked-player"><PixelBird id={row.birdId || "pigeon"} /><strong>{row.alias}</strong></div></td><td><strong>{query.kind === "rating" ? row.rating : query.kind === "wins" ? row.wins : row.score}</strong></td><td>{row.wins}</td><td>{row.matchesPlayed}</td></tr>)}</tbody></table></div>}
    <div className="pagination"><button className="button button-secondary" disabled={query.page <= 1 || game.rankingLoading} onClick={() => game.changeRanking({ page: query.page - 1 })}>{t("common.previous")}</button><span>{t("common.page", { page: query.page })}</span><button className="button button-secondary" disabled={game.rankingLoading || rows.length < (game.ranking?.pageSize || 20)} onClick={() => game.changeRanking({ page: query.page + 1 })}>{t("common.next")}</button></div>
  </>;
}

export function ResultView() {
  const game = useGame();
  const { t } = useTranslation();
  const practice = game.mode === "practice";
  const title = practice ? "results.practice" : !game.result?.winnerId ? "results.draw" : game.result.winnerId === game.localPlayerId ? "results.win" : "results.loss";
  const rows = game.result?.players || game.state?.players.map((player) => ({ playerId: player.id, alias: player.alias, birdId: player.birdId, score: player.hits, shots: player.shots, foodConsumed: player.foodConsumed, bestCombo: player.bestCombo, xp: 0, ratingBefore: 0, ratingAfter: 0 })) || [];
  return <><div className={`result-heading ${title === "results.win" ? "result-victory" : ""}`}><GameIcon name={title === "results.win" ? "emoji_events" : practice ? "flight" : "military_tech"} /><h3>{t(title)}</h3><p>{t(practice ? "results.practiceNote" : "results.official")}</p></div><div className="result-grid">{rows.map((row) => <article className={`result-player ${row.playerId === game.localPlayerId ? "result-local" : ""}`} key={row.playerId}><PixelBird id={row.birdId} large /><h3>{row.alias}</h3><strong className="result-score">{row.score}</strong><span>{t("stats.hits")}</span><dl>{([
    ["shots", row.shots], ["accuracy", t("common.percent", { value: row.shots ? Math.round(row.score / row.shots * 100) : 0 })], ["food", row.foodConsumed], ["combo", row.bestCombo], ["xp", row.xp]
  ] as const).map(([key, value]) => <div key={key}><dt>{t(`stats.${key}`)}</dt><dd>{value}</dd></div>)}{!practice && <div><dt>{t("results.ratingChange")}</dt><dd>{row.ratingAfter - row.ratingBefore > 0 ? "+" : ""}{row.ratingAfter - row.ratingBefore}</dd></div>}</dl></article>)}</div><div className="result-actions"><button className="button button-primary" onClick={() => void game.rematch()} disabled={game.busy}><GameIcon name="replay" />{t("results.rematch")}</button><button className="button button-secondary" onClick={() => { game.menu(); if (!practice) void game.startOnline(); else game.startPractice(); }}>{t("results.new")}</button><button className="button button-secondary" onClick={() => { game.menu(); game.openSheet("upgrades"); }}>{t("menu.upgrades")}</button><button className="button button-secondary" onClick={() => { game.menu(); game.openSheet("ranking"); }}>{t("menu.ranking")}</button><button className="text-button" onClick={game.menu}>{t("results.menu")}</button></div></>;
}
