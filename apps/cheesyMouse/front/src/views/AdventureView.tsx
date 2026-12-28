import { useTranslation } from "react-i18next";
import { THEMES } from "../../../shared/types";
import { totalStars } from "../models/storage";
import type { AppPresenter, AppSnapshot } from "../presenters/AppPresenter";
import { ArtIcon, WorldArt } from "../components/Art";
import { Button, Stars, UiIcon } from "../components/UI";

interface Props {
  presenter: AppPresenter;
  state: AppSnapshot;
}

export function WorldGrid({ presenter, state }: Props) {
  const { t } = useTranslation();
  return (
    <div className="world-grid">
      {THEMES.map((theme, index) => {
        const world = index + 1;
        const entries = state.catalog.filter((entry) => entry.world === world);
        const unlocked = entries.some((entry) =>
          state.progress.unlocked.includes(entry.id),
        );
        const complete = entries.filter(
          (entry) => state.progress.results[entry.id],
        ).length;
        const stars = entries.reduce(
          (sum, entry) => sum + (state.progress.results[entry.id]?.stars ?? 0),
          0,
        );
        return (
          <button
            className={`world-card ${unlocked ? "available" : "locked"}`}
            key={theme}
            disabled={!unlocked}
            onClick={() => presenter.selectWorld(world)}
          >
            <div className="world-illustration">
              <WorldArt theme={theme} />
              <span className="world-number">
                {String(world).padStart(2, "0")}
              </span>
              {!unlocked && (
                <span className="world-lock">
                  <UiIcon name="lock" />
                </span>
              )}
            </div>
            <div className="world-card-content">
              <div className="world-card-title">
                <h3>{t(`worlds.${world}.name`)}</h3>
                <UiIcon name={unlocked ? "arrow_forward" : "lock"} />
              </div>
              <p>{t(`worlds.${world}.description`)}</p>
              <div className="world-progress">
                <span>
                  {t("common.completed", {
                    count: complete,
                    total: entries.length,
                  })}
                </span>
                <span>
                  <UiIcon name="star" />
                  {stars}
                  <span className="muted"> / {entries.length * 3}</span>
                </span>
              </div>
              <div className="progress-track">
                <span
                  style={{
                    width: `${entries.length ? (complete / entries.length) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function AdventureView({ presenter, state }: Props) {
  const { t } = useTranslation();
  const completed = Object.keys(state.progress.results).length;
  const next =
    state.catalog.find((entry) => entry.id === state.progress.lastLevel) ??
    state.catalog[0];
  return (
    <div className="adventure-view screen-enter">
      <header className="page-heading">
        <div>
          <span className="eyebrow">{t("home.eyebrow")}</span>
          <h1>{t("home.title")}</h1>
          <p>{t("home.description")}</p>
        </div>
        <span className="quiet-badge">
          <UiIcon name="cloud_done" />
          {t(state.offlineReady ? "home.offline" : "home.preparing")}
        </span>
      </header>
      <section className="journey-panel">
        <div className="journey-art" aria-hidden="true" />
        <div className="journey-content">
          <span className="eyebrow">{t("home.next")}</span>
          <h2>{next ? t(next.nameKey) : t("appName")}</h2>
          <p>
            {next ? t("common.level", { number: next.id }) : ""}
            <span className="dot" />
            {t(`worlds.${next?.world ?? 1}.name`)}
          </p>
          <Button
            variant="primary"
            icon="play_arrow"
            disabled={!next || state.loading}
            onClick={() => presenter.play()}
          >
            {t(completed ? "home.continue" : "home.start")}
          </Button>
        </div>
        <div className="journey-stat">
          <ArtIcon kind="cheese" size={48} />
          <strong>
            {totalStars(state.progress)}
            <span> / {state.catalog.length * 3}</span>
          </strong>
          <span>{t("home.journey")}</span>
        </div>
      </section>
      <div className="section-heading">
        <div>
          <h2>{t("home.explore")}</h2>
          <p>{t("home.exploreHint")}</p>
        </div>
        <span className="text-note">
          {t("home.completed", { count: completed })}
        </span>
      </div>
      <WorldGrid presenter={presenter} state={state} />
      <footer className="adventure-footer">
        <span>
          <UiIcon name="favorite_border" />
          {t("home.unlimited")}
        </span>
        <Button
          variant="ghost"
          icon="construction"
          onClick={() => presenter.navigate("editor")}
        >
          {t("home.create")}
        </Button>
      </footer>
    </div>
  );
}

export function WorldsView({ presenter, state }: Props) {
  const { t } = useTranslation();
  return (
    <div className="screen-enter">
      <header className="page-heading">
        <div>
          <span className="eyebrow">
            {t("common.stars", {
              count: totalStars(state.progress),
              total: state.catalog.length * 3,
            })}
          </span>
          <h1>{t("home.explore")}</h1>
          <p>{t("home.exploreHint")}</p>
        </div>
      </header>
      <WorldGrid presenter={presenter} state={state} />
    </div>
  );
}

export function LevelsView({ presenter, state }: Props) {
  const { t } = useTranslation();
  const entries = state.catalog.filter((entry) => entry.world === state.world);
  return (
    <div className="levels-view screen-enter">
      <Button
        variant="ghost"
        icon="arrow_back"
        onClick={() => presenter.navigate("worlds")}
      >
        {t("common.all")}
      </Button>
      <header className="page-heading">
        <div>
          <span className="eyebrow">
            {t("common.world", { number: state.world })}
          </span>
          <h1>{t(`worlds.${state.world}.name`)}</h1>
          <p>{t(`worlds.${state.world}.description`)}</p>
        </div>
        <ArtIcon kind={state.world === 6 ? "cat" : "mouse"} size={80} />
      </header>
      <div className="level-world-art">
        <WorldArt theme={THEMES[state.world - 1]} />
      </div>
      <div className="level-list">
        {entries.map((entry) => {
          const result = state.progress.results[entry.id];
          const unlocked = state.progress.unlocked.includes(entry.id);
          return (
            <button
              className={`level-card ${unlocked ? "" : "locked"}`}
              key={entry.id}
              disabled={!unlocked || state.loading}
              onClick={() => presenter.play(entry.id)}
              aria-label={`${t("common.level", { number: entry.id })}: ${t(entry.nameKey)}`}
            >
              <span className={`level-medallion ${result ? "complete" : ""}`}>
                {unlocked ? (
                  String(entry.id).padStart(2, "0")
                ) : (
                  <UiIcon name="lock" />
                )}
              </span>
              <span className="level-detail">
                <span className="level-name">{t(entry.nameKey)}</span>
                <span className="level-hint">{t(entry.descriptionKey)}</span>
                {result && (
                  <span className="best-score">
                    {t(
                      result.bestSteps === null
                        ? "common.previousBest"
                        : "common.best",
                      { count: result.bestSteps ?? result.previousBestMoves },
                    )}
                  </span>
                )}
              </span>
              <span className="level-card-end">
                <Stars count={result?.stars ?? 0} />
                <UiIcon name={unlocked ? "arrow_forward" : "lock"} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
