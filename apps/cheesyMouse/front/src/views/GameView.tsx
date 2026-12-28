import { useTranslation } from "react-i18next";
import { COLORS } from "../../../shared/types";
import type { AppPresenter, AppSnapshot } from "../presenters/AppPresenter";
import { BoardView } from "../components/BoardView";
import { ArtIcon } from "../components/Art";
import { VirtualJoystick } from "../components/VirtualJoystick";
import { IconButton, UiIcon } from "../components/UI";

export function GameView({
  presenter,
  state,
}: {
  presenter: AppPresenter;
  state: AppSnapshot;
}) {
  const { t } = useTranslation();
  const { level, visual } = state;
  if (!level || !visual) return null;
  const total = level.entities.filter(
    (entity) => entity.type === "cheese",
  ).length;
  return (
    <div
      className="game-view"
      data-busy={state.busy || state.loading || !state.boardReady}
      aria-busy={state.busy || state.loading || !state.boardReady}
    >
      <header className="game-header">
        <IconButton
          icon="arrow_back"
          label={t(state.editorTest ? "game.returnEditor" : "game.levels")}
          onClick={() => presenter.exitGame()}
        />
        <div className="game-title">
          <span className="eyebrow">
            {state.editorTest
              ? t("game.test")
              : t("common.level", { number: level.id })}
          </span>
          <h1>{t(level.nameKey, { defaultValue: t("editor.customName") })}</h1>
        </div>
        <IconButton
          icon="pause"
          label={t("game.pause")}
          onClick={() => presenter.showDrawer("pause")}
        />
      </header>
      <div className="game-stats">
        <span className="cheese-counter">
          <ArtIcon kind="cheese" size={34} />
          <strong>
            {total - visual.remaining.length}
            <span> / {total}</span>
          </strong>
          <span>{t("game.cheese")}</span>
        </span>
        <span className="move-counter">
          <UiIcon name="route" />
          <strong>{visual.moves}</strong>
          <span>{t("common.moves")}</span>
        </span>
        {level.entities.some((entity) => entity.type === "key") && (
          <span className="key-inventory" aria-label={t("game.keys")}>
            {COLORS.filter((color) =>
              level.entities.some(
                (entity) => entity.type === "key" && entity.color === color,
              ),
            ).map((color) => (
              <span
                key={color}
                title={t(`colors.${color}`)}
                aria-label={`${t(`colors.${color}`)}: ${visual.inventory[color]}`}
                className={visual.inventory[color] ? "" : "empty"}
              >
                <ArtIcon kind="key" color={color} size={28} />
                {visual.inventory[color]}
              </span>
            ))}
          </span>
        )}
      </div>
      <div className="board-stage">
        <BoardView
          onReady={() => presenter.boardReady()}
          level={level}
          state={visual}
          effects={state.effects}
          speed={state.progress.settings.animationSpeed}
          onSwipe={
            state.progress.settings.controls !== "joystick"
              ? (direction) => presenter.tapDirection(direction)
              : undefined
          }
        />
      </div>
      <p className="game-instruction">
        {t(level.descriptionKey, { defaultValue: t("game.goal") })}
      </p>
      <div className="game-controls">
        {state.progress.settings.controls !== "swipe" ? (
          <VirtualJoystick
            presenter={presenter}
            disabled={Boolean(state.drawer) || state.game?.status !== "playing"}
          />
        ) : (
          <div className="swipe-hint">
            <UiIcon name="swipe" />
            <span>{t("game.controls")}</span>
          </div>
        )}
        <div className="action-buttons">
          {(["pull", "jump"] as const).map((action) => {
            const available = Boolean(
              action === "pull" ? level.rules.allowPull : level.rules.allowJump,
            );
            return (
              <button
                key={action}
                type="button"
                className={`action-button ${action}-button`}
                aria-label={t(`game.${action}`)}
                title={t(
                  available ? `game.${action}` : `game.${action}Unavailable`,
                )}
                aria-describedby={
                  available ? undefined : `${action}-unavailable`
                }
                disabled={
                  !available ||
                  Boolean(state.drawer) ||
                  !state.boardReady ||
                  state.loading ||
                  state.game?.status !== "playing"
                }
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  presenter.setActionHeld(action, true);
                }}
                onPointerUp={() => presenter.setActionHeld(action, false)}
                onPointerCancel={() => presenter.cancelAction(action)}
                onLostPointerCapture={() => presenter.cancelAction(action)}
                onKeyDown={(event) => {
                  if (event.code !== "Space") return;
                  event.preventDefault();
                  event.stopPropagation();
                  if (!event.repeat) presenter.setActionHeld(action, true);
                }}
                onKeyUp={(event) => {
                  if (event.code !== "Space") return;
                  event.preventDefault();
                  event.stopPropagation();
                  presenter.setActionHeld(action, false);
                }}
                onClick={(event) => {
                  if (event.detail === 0) presenter.performAction(action);
                }}
              >
                <strong>{t(`game.${action}Button`)}</strong>
                <span>{t(`game.${action}Label`)}</span>
              </button>
            );
          })}
          <span className="sr-only" id="pull-unavailable">
            {t("game.pullUnavailable")}
          </span>
          <span className="sr-only" id="jump-unavailable">
            {t("game.jumpUnavailable")}
          </span>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {t("game.status", {
          collected: total - visual.remaining.length,
          total,
          moves: visual.moves,
        })}{" "}
        {t("game.position", { x: visual.mouse.x + 1, y: visual.mouse.y + 1 })}
      </span>
    </div>
  );
}
