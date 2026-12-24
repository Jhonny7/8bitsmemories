import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { GameIcon } from "../components/GameIcon";
import { enemySpeciesForWorld, WORLDS } from "../game/catalog";
import { decorationKindsForWorld, supportsClouds, supportsVines, surfacesForWorld } from "../game/environment";
import { EnvironmentDrawing, PlatformDrawing } from "../components/EnvironmentDrawing";
import { enemyVisual, SPRITE_TILE_SIZE } from "../game/spriteCatalog";
import type { Enemy, Platform, Surface } from "../game/types";
import type { BuilderTool } from "../models/missionMaker";
import { useMakerPresenter } from "../presenters/useMakerPresenter";
import { DecorationDrawing, EnemyDrawing, MissionBuilderCanvas } from "./MissionBuilderCanvas";
import "./maker.scss";

function MakerNumberField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);

  const commit = () => {
    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const next = Math.max(min, Math.min(max, Math.round(parsed)));
    setDraft(String(next));
    if (next !== value) onChange(next);
  };

  const adjust = (direction: -1 | 1) => {
    const parsed = Number(draft);
    const current = Number.isFinite(parsed) ? parsed : value;
    const next = Math.max(min, Math.min(max, Math.round(current + direction * step)));
    setDraft(String(next));
    if (next !== value) onChange(next);
  };

  return <div className="maker-number-field">
    <label htmlFor={id}>{label}</label>
    <span className="maker-number-stepper">
      <button type="button" aria-label={`${t("maker.decrease")} ${label}`} disabled={Number(draft) <= min} onClick={() => adjust(-1)}>−</button>
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      <button type="button" aria-label={`${t("maker.increase")} ${label}`} disabled={Number(draft) >= max} onClick={() => adjust(1)}>+</button>
    </span>
  </div>;
}

const basePlatformKinds: Platform["kind"][] = ["solid", "oneWay", "moving", "crumble"];
const enemyKinds: Enemy["kind"][] = ["walker", "swimmer", "flyer", "charger", "jumper", "ambusher"];
const tools: { tool: BuilderTool; icon: string }[] = [
  { tool: "select", icon: "touch_app" }, { tool: "enemy", icon: "pets" }, { tool: "charge", icon: "bolt" }, { tool: "platform", icon: "view_agenda" },
  { tool: "decoration", icon: "forest" }, { tool: "water", icon: "water" }, { tool: "air", icon: "bubble_chart" },
  { tool: "hazard", icon: "warning_amber" }, { tool: "checkpoint", icon: "flag" },
  { tool: "gap", icon: "border_clear" }, { tool: "vine", icon: "gesture" }, { tool: "collectible", icon: "auto_awesome" },
];

export function MakerView() {
  const { t } = useTranslation();
  const editor = useMakerPresenter();
  const { mission, brush, selected, bounds, selectedPoint } = editor;
  if (!mission) return null;
  const platformKinds: Platform["kind"][] = [...basePlatformKinds, ...(supportsClouds(mission.world) ? ["cloud" as const] : [])];
  const surfaces = surfacesForWorld(mission.world);
  const brushChange = (change: Partial<typeof brush>) => editor.setBrush({ ...brush, ...change });
  const canResize = selected && ["platform", "water", "air", "decoration", "hazard", "gap", "vine"].includes(selected.type);
  const selectedEnemy = selected?.type === "enemy" ? mission.enemies[selected.index] : null;
  const selectedPlatform = selected?.type === "platform" ? mission.platforms[selected.index] : null;
  const selectedVine = selected?.type === "vine" ? mission.vines?.[selected.index] : null;
  return <div className="maker-view maker-workspace">
    <p className="muted maker-intro">{t("maker.quickStart")}</p>
    <div className="maker-topbar">
      <label htmlFor="maker-mission">{t("maker.epoch")}<select id="maker-mission" value={editor.missionId} onChange={(event) => editor.selectMission(Number(event.target.value))}>{WORLDS.map((world) => <option key={world.id} value={world.id}>{String(world.id).padStart(2, "0")} · {t(world.nameKey)}</option>)}</select></label>
      <div className="maker-history"><button type="button" disabled={!editor.canUndo} onClick={editor.undo}><GameIcon name="undo" />{t("maker.undo")}</button><button type="button" disabled={!editor.canRedo} onClick={editor.redo}><GameIcon name="redo" />{t("maker.redo")}</button></div>
      <label className="maker-snap"><input type="checkbox" checked={editor.snap} onChange={(event) => editor.setSnap(event.target.checked)} />{t("maker.snap", { size: SPRITE_TILE_SIZE })}</label>
    </div>
    <div className="maker-workbench">
      <aside className="maker-palette" aria-label={t("maker.palette")}>
        <div className="maker-palette-tabs" role="group" aria-label={t("maker.tools")}>
          {tools.filter(({ tool }) => tool !== "vine" || supportsVines(mission.world)).map(({ tool, icon }) => <button type="button" key={tool} className={brush.tool === tool ? "selected" : ""} aria-pressed={brush.tool === tool} onClick={() => brushChange({ tool, ...(tool === "charge" ? { enemyKind: "charger" as const } : {}) })}><GameIcon name={icon} />{t(`maker.tool.${tool}`)}</button>)}
        </div>
        {(brush.tool === "enemy" || brush.tool === "charge") && <div className="maker-palette-content">
          <h3>{t("maker.enemies")}</h3>
          <div className="maker-asset-grid">{enemySpeciesForWorld(mission.world).map((species) => <button type="button" key={species} className={`maker-asset ${brush.enemySpecies === species ? "selected" : ""}`} aria-pressed={brush.enemySpecies === species} onClick={() => brushChange({ enemySpecies: species })}>
            <svg viewBox="0 0 112 72" aria-hidden="true"><EnemyDrawing worldKey={mission.worldKey} species={species} bounds={{ x: 2, y: 2, w: 108, h: 68 }} /></svg><span>{t(`species.${species}`)}</span><small>{t("maker.tilesHigh", { count: enemyVisual(species).tilesHigh })}</small>
          </button>)}</div>
          {brush.tool === "enemy" && <label>{t("maker.enemyBehavior")}<select value={brush.enemyKind} onChange={(event) => brushChange({ enemyKind: event.target.value as Enemy["kind"] })}>{enemyKinds.map((kind) => <option key={kind} value={kind}>{t(`maker.enemyKinds.${kind}`)}</option>)}</select></label>}
          {(brush.tool === "charge" || brush.enemyKind === "charger") && <>
            <label>{t("maker.chargeDirection")}<select value={brush.chargeDirection} onChange={(event) => brushChange({ chargeDirection: Number(event.target.value) as -1 | 1 })}><option value={-1}>{t("maker.directions.left")}</option><option value={1}>{t("maker.directions.right")}</option></select></label>
            <p>{t("maker.chargerGroupHint")}</p>
          </>}
          <label>{t("maker.enemyProjectile")}<select value={brush.projectile} onChange={(event) => brushChange({ projectile: event.target.value as typeof brush.projectile })}>{(["", "branch", "bubble", "fossil"] as const).map((value) => <option key={value} value={value}>{t(`maker.projectiles.${value || "none"}`)}</option>)}</select></label>
        </div>}
        {brush.tool === "platform" && <div className="maker-palette-content">
          <h3>{t("maker.platforms")}</h3>
          <div className="maker-asset-grid">{platformKinds.map((kind) => <button type="button" key={kind} className={`maker-asset ${brush.platformKind === kind ? "selected" : ""}`} aria-pressed={brush.platformKind === kind} onClick={() => brushChange({ platformKind: kind })}><svg viewBox="0 0 96 48" aria-hidden="true"><PlatformDrawing platform={{ id: "preview", x: 4, y: 18, w: 88, h: 24, surface: brush.surface, kind }} /></svg><span>{t(`maker.platformKinds.${kind}`)}</span></button>)}</div>
          <label>{t("maker.surface")}<select value={brush.surface} onChange={(event) => brushChange({ surface: event.target.value as Surface })}>{surfaces.map((surface) => <option key={surface} value={surface}>{t(`maker.surfaces.${surface}`)}</option>)}</select></label>
          <div className="maker-asset-grid">{surfaces.map((surface) => <button type="button" key={surface} className={`maker-asset ${brush.surface === surface ? "selected" : ""}`} aria-pressed={brush.surface === surface} onClick={() => brushChange({ surface })}><svg viewBox="0 0 96 48" aria-hidden="true"><PlatformDrawing platform={{ id: "surface", x: 4, y: 16, w: 88, h: 26, kind: "solid", surface }} /></svg><span>{t(`maker.surfaces.${surface}`)}</span></button>)}</div>
          {brush.platformKind === "cloud" && <p>{t("maker.cloudHint")}</p>}
        </div>}
        {brush.tool === "collectible" && <div className="maker-palette-content"><div className="maker-asset-grid">{(["clock5", "clock10", "shield", "energy"] as const).map((kind) => <button type="button" key={kind} className={`maker-asset ${(brush.collectibleKind ?? "clock5") === kind ? "selected" : ""}`} aria-pressed={(brush.collectibleKind ?? "clock5") === kind} onClick={() => brushChange({ collectibleKind: kind })}><svg viewBox="0 0 48 48" aria-hidden="true"><EnvironmentDrawing sprite={kind} bounds={{ x: 6, y: 6, w: 36, h: 36 }} /></svg><span>{t(`maker.collectibles.${kind}`)}</span></button>)}</div></div>}
        {brush.tool === "decoration" && <div className="maker-palette-content"><h3>{t("maker.nature")}</h3><div className="maker-asset-grid">{decorationKindsForWorld(mission.world).map((kind) => <button key={kind} type="button" className={`maker-asset ${brush.decorationKind === kind ? "selected" : ""}`} aria-pressed={brush.decorationKind === kind} onClick={() => brushChange({ decorationKind: kind })}><svg viewBox="0 0 48 72" aria-hidden="true"><DecorationDrawing kind={kind} bounds={{ x: 0, y: 0, w: 48, h: 72 }} /></svg><span>{t(`maker.decorations.${kind}`)}</span></button>)}</div><p>{t("maker.natureHint")}</p></div>}
        {["platform", "water", "air", "hazard", "gap", "vine"].includes(brush.tool) && <div className="maker-brush-length"><label htmlFor="maker-brush-length">{t("maker.lengthTiles", { count: brush.widthTiles })}<input id="maker-brush-length" type="range" min="1" max="20" step="1" value={brush.widthTiles} onChange={(event) => brushChange({ widthTiles: Number(event.target.value) })} /></label><div className="maker-size-presets">{[2, 4, 8, 12].map((size) => <button type="button" key={size} aria-pressed={brush.widthTiles === size} onClick={() => brushChange({ widthTiles: size })}>{t("maker.tiles", { count: size })}</button>)}</div></div>}
        {["select", "water", "air", "hazard", "checkpoint", "gap", "vine", "charge"].includes(brush.tool) && <p className="maker-palette-hint">{t(`maker.toolHint.${brush.tool}`)}</p>}
      </aside>
      <div className="maker-stage-column">
        <div className="maker-editor">
          <div className="maker-stage-toolbar"><strong>{t(`maker.tool.${brush.tool}`)}</strong><span>{t("maker.viewRange", { from: Math.round(editor.cameraX / SPRITE_TILE_SIZE), to: Math.round((editor.cameraX + 480) / SPRITE_TILE_SIZE) })}</span></div>
          <MissionBuilderCanvas mission={mission} cameraX={editor.cameraX} tool={brush.tool} snap={editor.snap} selected={selected} onSelect={editor.setSelected} onPlace={editor.place} onMove={editor.move} onResize={editor.resize} onDelete={editor.remove} />
          <div className="maker-pan-row"><button type="button" onClick={() => editor.setCameraX(editor.cameraX - 240)} aria-label={t("maker.previousArea")}><GameIcon name="chevron_left" /></button><label htmlFor="maker-camera">{t("maker.pan")}<input id="maker-camera" type="range" min="0" max={Math.max(0, mission.width - 480)} step="24" value={editor.cameraX} onChange={(event) => editor.setCameraX(Number(event.target.value))} /></label><button type="button" onClick={() => editor.setCameraX(editor.cameraX + 240)} aria-label={t("maker.nextArea")}><GameIcon name="chevron_right" /></button></div>
          <p id="maker-canvas-help" className="muted compact-note">{t("maker.canvasHelp")}</p>
        </div>
        <section className="maker-inspector" aria-label={t("maker.selection")}>
          {selected && bounds && selectedPoint ? <>
            <div className="maker-inspector-heading"><h3>{selectedEnemy ? t(`species.${selectedEnemy.species}`) : t(`maker.selectionTypes.${selected.type}`)}</h3><button type="button" onClick={() => brushChange({ tool: "select" })}><GameIcon name="open_with" />{t("maker.tool.select")}</button><button type="button" disabled={!editor.canRemove} onClick={editor.remove}><GameIcon name="delete_outline" />{t("maker.delete")}</button></div>
            <div className="maker-inspector-fields">
              <MakerNumberField label={t("maker.x")} value={Math.round(selectedPoint.x)} min={0} max={mission.width} onChange={(x) => editor.moveExact(selected, { ...selectedPoint, x })} />
              {selected.type !== "gap" && <MakerNumberField label={t("maker.y")} value={Math.round(selectedPoint.y)} min={selected.type === "water" ? -270 : 0} max={270} onChange={(y) => editor.moveExact(selected, { ...selectedPoint, y })} />}
              {canResize && <>
                {selected.type !== "vine" && <MakerNumberField label={t("maker.lengthPixels")} value={bounds.w} min={selected.type === "platform" ? 24 : 12} max={mission.width - bounds.x} onChange={(length) => editor.resize(selected, length, bounds.h)} />}
                {selected.type !== "gap" && <MakerNumberField label={t("maker.height")} value={bounds.h} min={selected.type === "water" ? 1 : selectedVine ? Math.ceil(Math.max(24, selectedVine.amplitude / 0.8)) : 8} max={(selected.type === "water" ? 300 : 270) - bounds.y} onChange={(height) => editor.resize(selected, bounds.w, height)} />}
              </>}
            </div>
            {selectedVine && <div className="maker-inspector-fields">
              <MakerNumberField label={t("maker.vineAmplitude")} value={selectedVine.amplitude} min={0} max={Math.floor(Math.min(100, selectedVine.length * 0.8, selectedVine.x - 12, mission.width - selectedVine.x - 12))} onChange={(amplitude) => editor.setVine({ amplitude })} />
              <MakerNumberField label={t("maker.vinePeriod")} value={selectedVine.period} min={1} max={20} onChange={(period) => editor.setVine({ period })} />
            </div>}
            {selectedEnemy && <div className="maker-inspector-fields"><label>{t("maker.enemyBehavior")}<select value={selectedEnemy.kind} onChange={(event) => editor.setEnemyKind(event.target.value as Enemy["kind"])}>{enemyKinds.map((kind) => <option key={kind} value={kind}>{t(`maker.enemyKinds.${kind}`)}</option>)}</select></label><label>{t("maker.enemyProjectile")}<select value={selectedEnemy.attack?.projectile ?? ""} onChange={(event) => editor.setEnemyProjectile(event.target.value as typeof brush.projectile)}>{(["", "branch", "bubble", "fossil"] as const).map((value) => <option key={value} value={value}>{t(`maker.projectiles.${value || "none"}`)}</option>)}</select></label>{selectedEnemy.kind === "charger" && <label>{t("maker.chargeDirection")}<select value={selectedEnemy.chargeDirection ?? 1} onChange={(event) => editor.setEnemyChargeDirection(Number(event.target.value) as -1 | 1)}><option value={-1}>{t("maker.directions.left")}</option><option value={1}>{t("maker.directions.right")}</option></select></label>}</div>}
            {selectedPlatform && <div className="maker-inspector-fields"><label>{t("maker.kind")}<select value={selectedPlatform.kind} onChange={(event) => editor.setPlatformKind(event.target.value as Platform["kind"])}>{platformKinds.map((kind) => <option key={kind} value={kind}>{t(`maker.platformKinds.${kind}`)}</option>)}</select></label><label>{t("maker.surface")}<select value={selectedPlatform.surface} onChange={(event) => editor.setPlatformSurface(event.target.value as Surface)}>{surfaces.map((surface) => <option key={surface} value={surface}>{t(`maker.surfaces.${surface}`)}</option>)}</select></label></div>}
            {!editor.canRemove && <p className="muted compact-note">{t("maker.requiredPiece")}</p>}
          </> : <p className="muted">{t("maker.selectHint")}</p>}
        </section>
      </div>
    </div>
    <details className="maker-mission-settings"><summary>{t("maker.missionSettings")}</summary><div className="maker-inspector-fields">
      <MakerNumberField label={t("maker.duration")} value={mission.timeLimit} min={300} max={420} onChange={(timeLimit) => editor.update({ timeLimit, timeCap: Math.max(timeLimit, mission.timeCap) })} />
      <MakerNumberField label={t("maker.levelWidthPixels")} value={mission.width} min={editor.minimumWidth} max={50000} onChange={(width) => editor.update({ width })} />
    </div><p className="muted compact-note">{t("maker.lengthHint")}</p></details>
    {editor.error && <p className="error-message" role="alert">{t("maker.saveError")}</p>}
    {editor.placementError && <p className="error-message" role="status">{t("maker.placementBlocked")}</p>}
    <div className="maker-actions"><button type="button" className="button button-primary" onClick={editor.save}><GameIcon name="save" />{t(editor.saved ? "maker.savedShort" : "maker.save")}</button><button type="button" className="button button-secondary" onClick={editor.exportDraft}><GameIcon name="download" />{t("maker.export")}</button>{selected?.type === "checkpoint" && <button type="button" className="button button-secondary" onClick={editor.testFromSelectedCheckpoint}><GameIcon name="flag" />{t("maker.testFromMarker")}</button>}<button type="button" className="button button-secondary" onClick={() => editor.test()}><GameIcon name="play_arrow" />{t("maker.test")}</button></div>
    <p className="muted compact-note" role="status">{t(editor.saved ? "maker.saved" : "maker.unsaved")}</p>
  </div>;
}
