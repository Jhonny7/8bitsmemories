import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useGame } from "../context/GameContext";
import { worldById } from "../game/catalog";
import { GameIcon } from "../components/GameIcon";
import { WorldBackdrop } from "../components/WorldBackdrop";

const guardianByWorld: Record<string, string> = {
  ediacaran: "dickinsonia",
  ordovician: "orthoceratida",
  middleCretaceous: "spinosaurus",
  holocene: "aurochs",
};

function portraitSource(portrait: string, worldKey?: string, boss?: string | null): string | null {
  const base = import.meta.env.BASE_URL;
  if (portrait === "family") return `${base}art/chrono-mother-portrait.png`;
  if (portrait === "anomaly") return `${base}art/temporal-echo-portrait.png`;
  if (portrait === "enemy" && worldKey) {
    const enemy = guardianByWorld[worldKey] || boss;
    return enemy ? `${base}assets/enemies/${worldKey}/${enemy}.png` : null;
  }
  return null;
}

function CharacterArt({ portrait, source, failed, onError }: {
  portrait: string;
  source: string | null;
  failed: boolean;
  onError: () => void;
}) {
  if (source && !failed) return <img src={source} alt="" onError={onError} />;
  if (portrait === "chrono") {
    return <span className="story-chrono-sprite" aria-hidden="true" />;
  }
  return <GameIcon name={portrait === "anomaly" ? "auto_awesome" : portrait === "family" ? "favorite" : "pets"} />;
}

export function StoryView() {
  const game = useGame();
  const { t } = useTranslation();
  const [portraitFailed, setPortraitFailed] = useState(false);
  const story = game.story;
  if (!story) return null;

  const world = story.worldId === null ? null : worldById(story.worldId);
  const prefix = story.worldId === null
    ? `dialogue.global.lines.${story.line}`
    : `dialogue.worlds.${story.worldId}.lines.${story.line}`;
  const speakerId = t(`${prefix}.speaker`, { defaultValue: "chrono" });
  const portrait = t(`${prefix}.portrait`, { defaultValue: "chrono" });
  const guardian = world?.boss || (world ? guardianByWorld[world.key] : undefined);
  const speaker = speakerId === "enemy" && guardian
    ? t(`species.${guardian}`)
    : t(`dialogue.characters.${speakerId}`);
  const source = portraitSource(portrait, world?.key, world?.boss);
  const total = story.worldId === null ? 7 : 3;
  const worldKey = world?.key || "lateCretaceous";

  return <section className="story-dialogue" aria-live="polite">
    <div className={`story-stage ${world ? "" : "story-stage-global"}`} aria-hidden="true">
      <WorldBackdrop worldKey={worldKey} />
      <div className="story-stage-shade" />
      {!world && <span className="story-stage-meteor" />}
      {portrait === "chrono" && <span className="story-stage-chrono" />}
      <div className={`story-stage-speaker story-stage-speaker-${portrait}`}>
        <CharacterArt portrait={portrait} source={source} failed={portraitFailed} onError={() => setPortraitFailed(true)} />
      </div>
      <div className="story-stage-caption">
        {world ? <><strong>{t(world.nameKey)}</strong><span>{t(world.eraKey)} · {t(world.ageKey)}</span></> : <strong>{t("dialogue.title")}</strong>}
      </div>
    </div>
    <div className="story-dialogue-row">
      <div className={`story-portrait story-portrait-${portrait}`}>
        <CharacterArt portrait={portrait} source={source} failed={portraitFailed} onError={() => setPortraitFailed(true)} />
      </div>
      <div className="story-bubble">
        <strong>{speaker}</strong>
        <p>{t(`${prefix}.text`)}</p>
      </div>
    </div>
    <div className="story-progress" role="progressbar" aria-label={t("dialogue.progress", { current: story.line + 1, total })} aria-valuemin={1} aria-valuemax={total} aria-valuenow={story.line + 1}>
      {Array.from({ length: total }, (_, index) => <span key={index} className={index <= story.line ? "active" : ""} />)}
    </div>
    <div className="story-actions">
      <button className="text-button" onClick={() => game.advanceStory(true)}>{t("dialogue.neverShow")}</button>
      <button className="button button-primary" onClick={() => game.advanceStory()}>
        {t(story.line + 1 === total ? "dialogue.begin" : "dialogue.next")}<GameIcon name="arrow_forward" />
      </button>
    </div>
  </section>;
}
