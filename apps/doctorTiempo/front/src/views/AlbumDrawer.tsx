import { useTranslation } from "react-i18next";
import { Button, SwipeableDrawer } from "@mui/material";
import { useAppContext } from "../context/AppContext";
import { getWorld } from "../data/worlds";

interface AlbumDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function AlbumDrawer({ open, onClose }: AlbumDrawerProps) {
  const { t } = useTranslation();
  const { save } = useAppContext();

  if (!save) return null;

  return (
    <SwipeableDrawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      onOpen={() => undefined}
      PaperProps={{ className: "app-drawer" }}
    >
      <div className="drawer-handle" aria-hidden="true" />
      <section className="drawer-panel drawer-panel-wide" aria-labelledby="album-title">
        <h2 id="album-title">{t("album.title")}</h2>
        <p className="drawer-note">{t("album.subtitle")}</p>

        {save.anomalyAlbumEntries.length === 0 && (
          <p className="drawer-empty">{t("album.empty")}</p>
        )}

        <div className="album-grid">
          {[1, 2, 3, 4, 5].map((worldId) => {
            const world = getWorld(worldId);
            const closed = save.closedWorlds.includes(worldId);
            return (
              <article key={worldId} className="album-world">
                <header>
                  <span className="album-year">{world.year}</span>
                  <h3>{t(world.nameKey)}</h3>
                </header>
                <ul className="album-artifacts">
                  {world.artifacts.map((artifact) => {
                    const state = save.artifactsState[artifact.id] ?? "undiscovered";
                    return (
                      <li key={artifact.id} className={`album-artifact state-${state}`}>
                        <span>{t(artifact.nameKey)}</span>
                        <strong>{t(`hud.artifact.state.${state}`)}</strong>
                      </li>
                    );
                  })}
                </ul>
                <p className="album-closure">
                  {closed ? t(world.closureKey) : t("album.locked")}
                </p>
              </article>
            );
          })}
        </div>

        <Button variant="outlined" fullWidth onClick={onClose}>
          {t("common.close")}
        </Button>
      </section>
    </SwipeableDrawer>
  );
}
