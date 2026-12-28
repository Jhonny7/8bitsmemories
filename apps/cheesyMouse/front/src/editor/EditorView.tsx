import { useRef, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import type { CatalogEntry, KeyColor } from "../../../shared/types";
import { COLORS, same } from "../../../shared/types";
import { BoardView } from "../components/BoardView";
import { ArtIcon } from "../components/Art";
import { Button, IconButton, UiIcon } from "../components/UI";
import { EditorPresenter, TOOLS, type Tool } from "./EditorPresenter";

const TOOL_ICONS: Partial<Record<Tool, string>> = {
  select: "touch_app",
  floor: "crop_square",
  wall: "view_module",
  fragile: "broken_image",
  ice: "ac_unit",
  water: "water",
  up: "north",
  down: "south",
  left: "west",
  right: "east",
  erase: "backspace",
  move: "open_with",
};

export function EditorView({
  presenter,
  catalog,
}: {
  presenter: EditorPresenter;
  catalog: CatalogEntry[];
}) {
  const { t } = useTranslation();
  const state = useSyncExternalStore(presenter.subscribe, presenter.snapshot);
  const input = useRef<HTMLInputElement>(null);
  const entity = state.level.entities.find(
    (item) => item.id === state.selectedId,
  );
  const colocated = state.selected
    ? state.level.entities.filter((item) => same(item, state.selected!))
    : [];
  return (
    <div className="editor-view screen-enter">
      <header className="page-heading">
        <div>
          <span className="eyebrow">{t("nav.editor")}</span>
          <h1>{t("editor.title")}</h1>
          <p>{t("editor.description")}</p>
        </div>
        <ArtIcon kind="box" size={64} />
      </header>
      <div className="editor-toolbar">
        <Button icon="add" onClick={() => presenter.newLevel()}>
          {t("editor.new")}
        </Button>
        <Button icon="content_copy" onClick={() => presenter.duplicate()}>
          {t("editor.duplicate")}
        </Button>
        <IconButton
          icon="undo"
          label={t("editor.undo")}
          disabled={!state.history.length}
          onClick={() => presenter.undo()}
        />
        <IconButton
          icon="redo"
          label={t("editor.redo")}
          disabled={!state.future.length}
          onClick={() => presenter.redo()}
        />
        <Button icon="upload_file" onClick={() => input.current?.click()}>
          {t("editor.import")}
        </Button>
        <Button
          icon="download"
          disabled={state.solving}
          onClick={() => presenter.exportLevel()}
        >
          {t("editor.export")}
        </Button>
        <Button
          variant="primary"
          icon="play_arrow"
          disabled={state.solving}
          onClick={() => presenter.test()}
        >
          {t("editor.test")}
        </Button>
        <input
          className="sr-only"
          ref={input}
          type="file"
          accept=".json,application/json"
          aria-label={t("editor.import")}
          onChange={(event) => {
            if (event.target.files?.[0])
              presenter.importFile(event.target.files[0]);
            event.target.value = "";
          }}
        />
      </div>
      <div className="editor-meta">
        <label>
          {t("editor.load")}
          <select
            value=""
            onChange={(event) => {
              const entry = catalog.find(
                (item) => item.id === Number(event.target.value),
              );
              if (entry) presenter.load(entry);
            }}
          >
            <option value="">{t("common.none")}</option>
            {catalog.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {t("common.level", { number: entry.id })} · {t(entry.nameKey)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("editor.width")}
          <select
            value={state.level.width}
            onChange={(event) =>
              presenter.resize(Number(event.target.value), state.level.height)
            }
          >
            {Array.from({ length: 11 }, (_, i) => (
              <option key={i} value={i + 5}>
                {i + 5}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("editor.height")}
          <select
            value={state.level.height}
            onChange={(event) =>
              presenter.resize(state.level.width, Number(event.target.value))
            }
          >
            {Array.from({ length: 11 }, (_, i) => (
              <option key={i} value={i + 5}>
                {i + 5}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("editor.world")}
          <select
            value={state.level.world}
            onChange={(event) => presenter.world(Number(event.target.value))}
          >
            {Array.from({ length: 6 }, (_, i) => (
              <option key={i} value={i + 1}>
                {t(`worlds.${i + 1}.name`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="editor-hint">{t("editor.editHint")}</p>
      <div className="editor-workspace">
        <section className="editor-palette">
          <h2>{t("editor.palette")}</h2>
          <div className="palette-tools">
            {TOOLS.map((tool) => (
              <button
                className={`palette-tool ${state.tool === tool ? "selected" : ""}`}
                key={tool}
                aria-pressed={state.tool === tool}
                onClick={() => presenter.choose(tool)}
              >
                {TOOL_ICONS[tool] ? (
                  <UiIcon name={TOOL_ICONS[tool]!} />
                ) : (
                  <ArtIcon kind={tool} size={32} />
                )}
                <span>{t(`editor.${tool}`)}</span>
              </button>
            ))}
          </div>
        </section>
        <div className="editor-canvas">
          <BoardView
            level={state.level}
            state={state.visual}
            onTile={
              state.watching ? undefined : (point) => presenter.tile(point)
            }
            selected={state.selected}
          />
          <div className="solver-tools">
            <Button icon="fact_check" onClick={() => presenter.validate()}>
              {t("editor.validate")}
            </Button>
            <Button
              variant="primary"
              icon={state.solving ? "stop" : "auto_awesome"}
              onClick={() =>
                state.solving ? presenter.cancel() : presenter.solve()
              }
            >
              {t(state.solving ? "editor.cancelSolve" : "editor.solve")}
            </Button>
          </div>
          {state.message && (
            <div
              className={`editor-result ${state.issues.length ? "invalid" : ""}`}
              role="status"
            >
              {t(state.message, {
                count: state.result?.steps ?? 0,
                states: state.result?.explored ?? 0,
              })}
              {state.issues.length > 0 && (
                <ul>
                  {state.issues.slice(0, 30).map((issue, i) => (
                    <li key={i}>
                      {t(`validation.${issue.code}`)} <code>{issue.path}</code>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {state.result?.status === "solved" && (
            <div className="solver-tools">
              <Button
                icon={state.watching ? "stop" : "play_arrow"}
                onClick={() =>
                  state.watching ? presenter.cancel() : presenter.watch()
                }
              >
                {t(state.watching ? "editor.cancelSolve" : "editor.replay")}
              </Button>
              <Button
                icon="download"
                onClick={() => presenter.exportSolution()}
              >
                {t("editor.solution")}
              </Button>
            </div>
          )}
          <p className="editor-hint">{t("editor.scoring")}</p>
        </div>
        <section className="editor-inspector">
          <h2>{t("editor.properties")}</h2>
          {state.selected && <p>{t("editor.tile", state.selected)}</p>}
          {colocated.length > 1 && (
            <select
              aria-label={t("editor.properties")}
              value={state.selectedId ?? ""}
              onChange={(event) =>
                presenter.select(state.selected!, event.target.value)
              }
            >
              {colocated.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id}
                </option>
              ))}
            </select>
          )}
          {entity && state.properties ? (
            <div className="entity-form">
              <label>
                {t("editor.id")}
                <input
                  value={state.properties.id}
                  maxLength={80}
                  onChange={(event) =>
                    presenter.property({ id: event.target.value })
                  }
                />
              </label>
              {["key", "door", "portal"].includes(entity.type) && (
                <label>
                  {t("editor.color")}
                  <select
                    value={state.properties.color}
                    onChange={(event) =>
                      presenter.property({
                        color: event.target.value as KeyColor,
                      })
                    }
                  >
                    {COLORS.map((color) => (
                      <option key={color} value={color}>
                        {t(`colors.${color}`)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {["switch", "plate"].includes(entity.type) && (
                <label>
                  {t("editor.targets")}
                  <input
                    value={state.properties.targets}
                    maxLength={2000}
                    onChange={(event) =>
                      presenter.property({ targets: event.target.value })
                    }
                  />
                </label>
              )}
              {entity.type === "portal" && (
                <label>
                  {t("editor.target")}
                  <input
                    value={state.properties.target}
                    maxLength={80}
                    onChange={(event) =>
                      presenter.property({ target: event.target.value })
                    }
                  />
                </label>
              )}
              {entity.type === "cat" && (
                <label>
                  {t("editor.route")}
                  <textarea
                    value={state.properties.route}
                    maxLength={2000}
                    onChange={(event) =>
                      presenter.property({ route: event.target.value })
                    }
                  />
                </label>
              )}
              {["switch", "gate", "bridge", "trap"].includes(entity.type) && (
                <label className="toggle-label">
                  <span>{t("editor.active")}</span>
                  <input
                    type="checkbox"
                    checked={state.properties.active}
                    onChange={(event) =>
                      presenter.property({ active: event.target.checked })
                    }
                  />
                </label>
              )}
              <Button icon="check" onClick={() => presenter.applyProperties()}>
                {t("editor.apply")}
              </Button>
            </div>
          ) : (
            <p className="editor-hint">{t("editor.readOnly")}</p>
          )}
        </section>
      </div>
      <details className="editor-source">
        <summary>{t("editor.source")}</summary>
        <div className="editor-meta">
          <label>
            {t("editor.id")}
            <input
              type="number"
              min="1"
              max="1000000"
              value={state.level.id}
              onChange={(event) =>
                presenter.meta({ id: Number(event.target.value) })
              }
            />
          </label>
          <label>
            {t("editor.nameKey")}
            <input
              value={state.level.nameKey}
              maxLength={80}
              onChange={(event) =>
                presenter.meta({ nameKey: event.target.value })
              }
            />
          </label>
          <label>
            {t("editor.descriptionKey")}
            <input
              value={state.level.descriptionKey}
              maxLength={80}
              onChange={(event) =>
                presenter.meta({ descriptionKey: event.target.value })
              }
            />
          </label>
        </div>
        <textarea
          aria-label={t("editor.source")}
          value={state.source}
          maxLength={100000}
          spellCheck={false}
          onChange={(event) => presenter.source(event.target.value)}
        />
        <Button icon="check" onClick={() => presenter.applySource()}>
          {t("editor.applySource")}
        </Button>
      </details>
      <p className="editor-hint">{t("editor.linkHint")}</p>
      <div className="entity-list">
        {state.level.entities.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              presenter.choose("select");
              presenter.select(item, item.id);
            }}
          >
            <ArtIcon kind={item.type} size={24} />
            <code>{item.id}</code>
            <span>
              {item.x}, {item.y}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
