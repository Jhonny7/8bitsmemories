import { useTranslation } from "react-i18next";
import { GameIcon } from "../components/GameIcon";
import { enemySpeciesForWorld, WORLDS } from "../game/catalog";
import { decorationKindsForWorld } from "../game/environment";
import { enemyVisual, SPRITE_TILE_SIZE } from "../game/spriteCatalog";
import type { Enemy, Platform, Surface } from "../game/types";
import type { BuilderTool } from "../models/missionMaker";
import { useMakerPresenter } from "../presenters/useMakerPresenter";
import { DecorationDrawing, EnemyDrawing, MissionBuilderCanvas } from "./MissionBuilderCanvas";
import "./maker.scss";

const platformKinds: Platform["kind"][] = ["solid", "oneWay", "moving", "crumble"];
const surfaces: Surface[] = ["rock", "sand", "wood", "mud", "ice", "hot"];
const enemyKinds: Enemy["kind"][] = ["walker", "swimmer", "flyer", "charger", "jumper", "ambusher"];
const tools: { tool: BuilderTool; icon: string }[] = [
  { tool: "select", icon: "touch_app" }, { tool: "enemy", icon: "pets" }, { tool: "platform", icon: "view_agenda" },
  { tool: "decoration", icon: "forest" }, { tool: "water", icon: "water" }, { tool: "air", icon: "bubble_chart" },
  { tool: "hazard", icon: "warning_amber" }, { tool: "checkpoint", icon: "flag" },
];

export function MakerView() {
  const { t } = useTranslation();
  const editor = useMakerPresenter();
  const { mission, brush, selected, bounds, selectedPoint } = editor;
  if (!mission) return null;
  const brushChange = (change: Partial<typeof brush>) => editor.setBrush({ ...brush, ...change });
  const canResize = selected && ["platform", "water", "air", "decoration", "hazard"].includes(selected.type);
  const selectedEnemy = selected?.type === "enemy" ? mission.enemies[selected.index] : null;
  const selectedPlatform = selected?.type === "platform" ? mission.platforms[selected.index] : null;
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
          {tools.map(({ tool, icon }) => <button type="button" key={tool} className={brush.tool === tool ? "selected" : ""} aria-pressed={brush.tool === tool} onClick={() => brushChange({ tool })}><GameIcon name={icon} />{t(`maker.tool.${tool}`)}</button>)}
        </div>
        {brush.tool === "enemy" && <div className="maker-palette-content">
          <h3>{t("maker.enemies")}</h3>
          <div className="maker-asset-grid">{enemySpeciesForWorld(mission.world).map((species) => <button type="button" key={species} className={`maker-asset ${brush.enemySpecies === species ? "selected" : ""}`} aria-pressed={brush.enemySpecies === species} onClick={() => brushChange({ enemySpecies: species })}>
            <svg viewBox="0 0 112 72" aria-hidden="true"><EnemyDrawing worldKey={mission.worldKey} species={species} bounds={{ x: 2, y: 2, w: 108, h: 68 }} /></svg><span>{t(`species.${species}`)}</span><small>{t("maker.tilesHigh", { count: enemyVisual(species).tilesHigh })}</small>
          </button>)}</div>
          <label>{t("maker.enemyBehavior")}<select value={brush.enemyKind} onChange={(event) => brushChange({ enemyKind: event.target.value as Enemy["kind"] })}>{enemyKinds.map((kind) => <option key={kind} value={kind}>{t(`maker.enemyKinds.${kind}`)}</option>)}</select></label>
          <label>{t("maker.enemyProjectile")}<select value={brush.projectile} onChange={(event) => brushChange({ projectile: event.target.value as typeof brush.projectile })}>{(["", "branch", "bubble", "fossil"] as const).map((value) => <option key={value} value={value}>{t(`maker.projectiles.${value || "none"}`)}</option>)}</select></label>
        </div>}
        {brush.tool === "platform" && <div className="maker-palette-content">
          <h3>{t("maker.platforms")}</h3>
          <div className="maker-asset-grid">{platformKinds.map((kind) => <button type="button" key={kind} className={`maker-asset ${brush.platformKind === kind ? "selected" : ""}`} aria-pressed={brush.platformKind === kind} onClick={() => brushChange({ platformKind: kind })}><span className={`maker-platform-swatch maker-platform-swatch-${kind}`} aria-hidden="true" /><span>{t(`maker.platformKinds.${kind}`)}</span></button>)}</div>
          <label>{t("maker.surface")}<select value={brush.surface} onChange={(event) => brushChange({ surface: event.target.value as Surface })}>{surfaces.map((surface) => <option key={surface} value={surface}>{t(`maker.surfaces.${surface}`)}</option>)}</select></label>
        </div>}
        {brush.tool === "decoration" && <div className="maker-palette-content"><h3>{t("maker.nature")}</h3><div className="maker-asset-grid">{decorationKindsForWorld(mission.world).map((kind) => <button key={kind} type="button" className={`maker-asset ${brush.decorationKind === kind ? "selected" : ""}`} aria-pressed={brush.decorationKind === kind} onClick={() => brushChange({ decorationKind: kind })}><svg viewBox="0 0 48 72" aria-hidden="true"><DecorationDrawing kind={kind} bounds={{ x: 0, y: 0, w: 48, h: 72 }} /></svg><span>{t(`maker.decorations.${kind}`)}</span></button>)}</div><p>{t("maker.natureHint")}</p></div>}
        {["platform", "water", "air", "hazard"].includes(brush.tool) && <div className="maker-brush-length"><label htmlFor="maker-brush-length">{t("maker.lengthTiles", { count: brush.widthTiles })}<input id="maker-brush-length" type="range" min="1" max="20" step="1" value={brush.widthTiles} onChange={(event) => brushChange({ widthTiles: Number(event.target.value) })} /></label><div className="maker-size-presets">{[2, 4, 8, 12].map((size) => <button type="button" key={size} aria-pressed={brush.widthTiles === size} onClick={() => brushChange({ widthTiles: size })}>{t("maker.tiles", { count: size })}</button>)}</div></div>}
        {["select", "water", "air", "hazard", "checkpoint"].includes(brush.tool) && <p className="maker-palette-hint">{t(`maker.toolHint.${brush.tool}`)}</p>}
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
            <div className="maker-inspector-fields"><label>{t("maker.x")}<input type="number" min="0" max={mission.width} value={Math.round(selectedPoint.x)} onChange={(event) => editor.move(selected, { ...selectedPoint, x: Number(event.target.value) })} /></label><label>{t("maker.y")}<input type="number" min="0" max="270" value={Math.round(selectedPoint.y)} onChange={(event) => editor.move(selected, { ...selectedPoint, y: Number(event.target.value) })} /></label>{canResize && <><label>{t("maker.lengthTiles", { count: Math.round(bounds.w / SPRITE_TILE_SIZE * 10) / 10 })}<input type="number" min="1" max="2000" step="1" value={Math.round(bounds.w / SPRITE_TILE_SIZE * 10) / 10} onChange={(event) => editor.resize(selected, Number(event.target.value) * SPRITE_TILE_SIZE, bounds.h)} /></label><label>{t("maker.height")}<input type="number" min="8" max={270 - bounds.y} value={bounds.h} onChange={(event) => editor.resize(selected, bounds.w, Number(event.target.value))} /></label></>}</div>
            {selectedEnemy && <div className="maker-inspector-fields"><label>{t("maker.enemyBehavior")}<select value={selectedEnemy.kind} onChange={(event) => editor.setEnemyKind(event.target.value as Enemy["kind"])}>{enemyKinds.map((kind) => <option key={kind} value={kind}>{t(`maker.enemyKinds.${kind}`)}</option>)}</select></label><label>{t("maker.enemyProjectile")}<select value={selectedEnemy.attack?.projectile ?? ""} onChange={(event) => editor.setEnemyProjectile(event.target.value as typeof brush.projectile)}>{(["", "branch", "bubble", "fossil"] as const).map((value) => <option key={value} value={value}>{t(`maker.projectiles.${value || "none"}`)}</option>)}</select></label></div>}
            {selectedPlatform && <div className="maker-inspector-fields"><label>{t("maker.kind")}<select value={selectedPlatform.kind} onChange={(event) => editor.setPlatformKind(event.target.value as Platform["kind"])}>{platformKinds.map((kind) => <option key={kind} value={kind}>{t(`maker.platformKinds.${kind}`)}</option>)}</select></label><label>{t("maker.surface")}<select value={selectedPlatform.surface} onChange={(event) => editor.setPlatformSurface(event.target.value as Surface)}>{surfaces.map((surface) => <option key={surface} value={surface}>{t(`maker.surfaces.${surface}`)}</option>)}</select></label></div>}
            {!editor.canRemove && <p className="muted compact-note">{t("maker.requiredPiece")}</p>}
          </> : <p className="muted">{t("maker.selectHint")}</p>}
        </section>
      </div>
    </div>
    <details className="maker-mission-settings"><summary>{t("maker.missionSettings")}</summary><div className="maker-inspector-fields"><label>{t("maker.duration")}<input type="number" min="300" max="420" step="30" value={mission.timeLimit} onChange={(event) => { const value = Number(event.target.value); if (value >= 300 && value <= 420) editor.update({ timeLimit: value, timeCap: Math.max(value, mission.timeCap) }); }} /></label><label>{t("maker.levelTiles")}<input type="number" min={Math.ceil(editor.minimumWidth / SPRITE_TILE_SIZE)} max={Math.floor(50000 / SPRITE_TILE_SIZE)} value={Math.ceil(mission.width / SPRITE_TILE_SIZE)} onChange={(event) => { const value = Number(event.target.value) * SPRITE_TILE_SIZE; if (value >= editor.minimumWidth && value <= 50000) editor.update({ width: value }); }} /></label></div><p className="muted compact-note">{t("maker.lengthHint")}</p></details>
    {editor.error && <p className="error-message" role="alert">{t("maker.saveError")}</p>}
    <div className="maker-actions"><button type="button" className="button button-primary" onClick={editor.save}><GameIcon name="save" />{t(editor.saved ? "maker.savedShort" : "maker.save")}</button><button type="button" className="button button-secondary" onClick={editor.exportDraft}><GameIcon name="download" />{t("maker.export")}</button><button type="button" className="button button-secondary" onClick={editor.test}><GameIcon name="play_arrow" />{t("maker.test")}</button></div>
    <p className="muted compact-note" role="status">{t(editor.saved ? "maker.saved" : "maker.unsaved")}</p>
  </div>;
}
