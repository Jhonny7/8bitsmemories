import { useTranslation } from "react-i18next";
import { Button, SwipeableDrawer } from "@mui/material";
import { getWorld } from "../data/worlds";

interface ClosureDrawerProps {
  worldId: number | null;
  onClose: () => void;
}

export function ClosureDrawer({ worldId, onClose }: ClosureDrawerProps) {
  const { t } = useTranslation();
  const world = worldId ? getWorld(worldId) : null;

  return (
    <SwipeableDrawer
      anchor="bottom"
      open={Boolean(world)}
      onClose={onClose}
      onOpen={() => undefined}
      PaperProps={{ className: "app-drawer" }}
    >
      <div className="drawer-handle" aria-hidden="true" />
      <section className="drawer-panel" aria-labelledby="closure-title">
        <p className="drawer-eyebrow">{world?.year}</p>
        <h2 id="closure-title">{t("album.closureTitle")}</h2>
        <h3>{world ? t(world.nameKey) : ""}</h3>
        <p className="drawer-closure">{world ? t(world.closureKey) : ""}</p>
        <Button variant="contained" fullWidth onClick={onClose}>
          {t("common.close")}
        </Button>
      </section>
    </SwipeableDrawer>
  );
}
