import SwipeableDrawer from "@mui/material/SwipeableDrawer";
import { useTranslation } from "react-i18next";
import { stars } from "../../../shared/engine";
import { LANGUAGES, type Language } from "../models/storage";
import type { AppPresenter, AppSnapshot } from "../presenters/AppPresenter";
import { ArtIcon } from "../components/Art";
import { Button, IconButton, Stars } from "../components/UI";

export function DrawersView({
  presenter,
  state,
}: {
  presenter: AppPresenter;
  state: AppSnapshot;
}) {
  const { t } = useTranslation();
  const settings = state.progress.settings;
  const close = () => presenter.closeDrawer();
  const terminal = state.drawer === "victory" || state.drawer === "defeat";
  return (
    <SwipeableDrawer
      anchor="bottom"
      open={Boolean(state.drawer)}
      onOpen={() => undefined}
      onClose={close}
      disableSwipeToOpen
      disableDiscovery
      disableBackdropTransition={settings.reducedEffects}
      disableEscapeKeyDown={terminal}
      slotProps={{ paper: { className: "game-drawer" } }}
    >
      <section
        className="drawer-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
      >
        <div className="drawer-handle" />
        {!terminal && (
          <div className="drawer-close">
            <IconButton
              icon="close"
              label={t("common.close")}
              onClick={close}
            />
          </div>
        )}
        {state.drawer === "pause" && (
          <>
            <ArtIcon kind="mouse" size={90} />
            <h2 id="drawer-title">{t("pause.title")}</h2>
            <p>{t("pause.description")}</p>
            <div className="drawer-actions">
              <Button
                variant="primary"
                icon="play_arrow"
                onClick={() => presenter.showDrawer(null)}
              >
                {t("pause.resume")}
              </Button>
              <Button
                icon="tune"
                onClick={() => presenter.showDrawer("settings")}
              >
                {t("nav.settings")}
              </Button>
              <Button
                variant="ghost"
                icon="logout"
                onClick={() => presenter.exitGame()}
              >
                {t("pause.exit")}
              </Button>
            </div>
          </>
        )}
        {state.drawer === "victory" && state.level && state.game && (
          <>
            <div className="victory-mascot">
              <ArtIcon kind="mouse" size={110} />
              <ArtIcon kind="cheese" size={66} />
            </div>
            <Stars count={stars(state.level, state.game.moves)} large />
            <h2 id="drawer-title">{t("victory.title")}</h2>
            <p>
              {t(
                !state.level.nextLevel && !state.editorTest
                  ? "victory.final"
                  : "victory.description",
              )}
            </p>
            <div className="result-stats">
              <strong>{t("victory.moves", { count: state.game.moves })}</strong>
              {state.game.moves === state.level.scoring.optimalMoves && (
                <span>{t("victory.optimal")}</span>
              )}
            </div>
            <div className="drawer-actions">
              {state.editorTest ? (
                <Button
                  variant="primary"
                  icon="construction"
                  onClick={() => presenter.exitGame()}
                >
                  {t("game.returnEditor")}
                </Button>
              ) : (
                state.level.nextLevel !== null && (
                  <Button
                    variant="primary"
                    icon="arrow_forward"
                    onClick={() => presenter.play(state.level!.nextLevel!)}
                  >
                    {t("victory.next")}
                  </Button>
                )
              )}
              <Button icon="replay" onClick={() => presenter.restart()}>
                {t("victory.replay")}
              </Button>
              <Button
                variant="ghost"
                icon="grid_view"
                onClick={() => presenter.exitGame()}
              >
                {t("game.levels")}
              </Button>
            </div>
          </>
        )}
        {state.drawer === "defeat" && (
          <>
            <ArtIcon
              kind={state.game?.reason === "cat" ? "cat" : "mouse"}
              size={100}
            />
            <h2 id="drawer-title">{t("defeat.title")}</h2>
            <p>{t(`defeat.${state.game?.reason ?? "trap"}`)}</p>
            <div className="drawer-actions">
              <Button icon="replay" onClick={() => presenter.restart()}>
                {t("defeat.retry")}
              </Button>
              <Button
                variant="ghost"
                icon="grid_view"
                onClick={() => presenter.exitGame()}
              >
                {t("game.levels")}
              </Button>
            </div>
          </>
        )}
        {state.drawer === "settings" && (
          <>
            <h2 id="drawer-title">{t("settings.title")}</h2>
            <p>{t("settings.local")}</p>
            <div className="settings-form">
              <label>
                {t("settings.language")}
                <select
                  aria-label={t("settings.language")}
                  value={settings.language}
                  onChange={(event) =>
                    presenter.settings({
                      language: event.target.value as Language,
                    })
                  }
                >
                  {LANGUAGES.map((language) => (
                    <option key={language} value={language}>
                      {t(`languages.${language}`)}
                    </option>
                  ))}
                </select>
              </label>
              <h3>{t("settings.sound")}</h3>
              {(["music", "effects"] as const).map((key) => (
                <label className="range-label" key={key}>
                  <span>
                    {t(`settings.${key}`)}
                    <span className="setting-value" aria-hidden="true">
                      {t("common.percent", {
                        count: Math.round(settings[key] * 100),
                      })}
                    </span>
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={settings[key]}
                    onChange={(event) =>
                      presenter.settings({ [key]: Number(event.target.value) })
                    }
                  />
                </label>
              ))}
              {(["muted", "vibration"] as const).map((key) => (
                <label className="toggle-label" key={key}>
                  <span>{t(`settings.${key}`)}</span>
                  <input
                    type="checkbox"
                    checked={settings[key]}
                    onChange={(event) =>
                      presenter.settings({ [key]: event.target.checked })
                    }
                  />
                </label>
              ))}
              <h3>{t("settings.display")}</h3>
              <label className="range-label">
                <span>
                  {t("settings.fontSize")}
                  <span className="setting-value" aria-hidden="true">
                    {t("common.percent", {
                      count: Math.round(settings.fontSize * 100),
                    })}
                  </span>
                </span>
                <input
                  type="range"
                  min="0.85"
                  max="1.3"
                  step="0.05"
                  value={settings.fontSize}
                  onChange={(event) =>
                    presenter.settings({ fontSize: Number(event.target.value) })
                  }
                />
              </label>
              <label className="range-label">
                <span>
                  {t("settings.animationSpeed")}
                  <span className="setting-value" aria-hidden="true">
                    {t("common.milliseconds", {
                      count: settings.animationSpeed,
                    })}
                  </span>
                </span>
                <input
                  type="range"
                  min="60"
                  max="350"
                  step="10"
                  value={settings.animationSpeed}
                  onChange={(event) =>
                    presenter.settings({
                      animationSpeed: Number(event.target.value),
                    })
                  }
                />
              </label>
              <label className="toggle-label">
                <span>{t("settings.reducedEffects")}</span>
                <input
                  type="checkbox"
                  checked={settings.reducedEffects}
                  onChange={(event) =>
                    presenter.settings({ reducedEffects: event.target.checked })
                  }
                />
              </label>
              <label className="toggle-label">
                <span>{t("settings.singleStep")}</span>
                <input
                  type="checkbox"
                  checked={settings.singleStep}
                  onChange={(event) =>
                    presenter.settings({ singleStep: event.target.checked })
                  }
                />
              </label>
              <label>
                {t("settings.controls")}
                <select
                  value={settings.controls}
                  onChange={(event) =>
                    presenter.settings({
                      controls: event.target.value as typeof settings.controls,
                    })
                  }
                >
                  {(["both", "joystick", "swipe"] as const).map((control) => (
                    <option key={control} value={control}>
                      {t(`settings.${control}`)}
                    </option>
                  ))}
                </select>
              </label>
              {state.screen === "game" && (
                <>
                  <Button icon="replay" onClick={() => presenter.restart()}>
                    {t("game.restart")}
                  </Button>
                  <Button
                    icon="help_outline"
                    onClick={() => presenter.showDrawer("help")}
                  >
                    {t("game.help")}
                  </Button>
                </>
              )}
              <Button
                variant="danger"
                icon="delete_outline"
                onClick={() => presenter.showDrawer("reset")}
              >
                {t("settings.reset")}
              </Button>
            </div>
          </>
        )}
        {state.drawer === "reset" && (
          <>
            <h2 id="drawer-title">{t("settings.resetTitle")}</h2>
            <p>{t("settings.resetDescription")}</p>
            <div className="drawer-actions">
              <Button
                variant="danger"
                icon="delete_outline"
                onClick={() => presenter.resetProgress()}
              >
                {t("settings.resetConfirm")}
              </Button>
              <Button onClick={() => presenter.showDrawer("settings")}>
                {t("common.cancel")}
              </Button>
            </div>
          </>
        )}
        {state.drawer === "credits" && (
          <>
            <ArtIcon kind="cheese" size={84} />
            <h2 id="drawer-title">{t("credits.title")}</h2>
            <p>{t("credits.description")}</p>
            <p>{t("credits.tools")}</p>
            <p>{t("credits.rules")}</p>
            <Button variant="primary" onClick={close}>
              {t("common.done")}
            </Button>
          </>
        )}
        {state.drawer === "help" && (
          <>
            <h2 id="drawer-title">{t("help.title")}</h2>
            <p>{t("help.intro")}</p>
            <div className="help-list">
              {(
                [
                  "cheese",
                  "box",
                  "key",
                  "fragile",
                  "mechanisms",
                  "portal",
                  "jump",
                ] as const
              ).map((key, index) => (
                <div key={key}>
                  <ArtIcon
                    kind={
                      [
                        "cheese",
                        "box",
                        "key",
                        "exit",
                        "switch",
                        "portal",
                        "mouse",
                      ][index]
                    }
                    size={50}
                  />
                  <p>{t(`help.${key}`)}</p>
                </div>
              ))}
            </div>
            <Button variant="primary" onClick={close}>
              {t("common.done")}
            </Button>
          </>
        )}
      </section>
    </SwipeableDrawer>
  );
}
