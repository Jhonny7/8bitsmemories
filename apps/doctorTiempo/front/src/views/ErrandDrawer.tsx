import { useTranslation } from "react-i18next";
import { Button, SwipeableDrawer } from "@mui/material";
import type { ErrandOffer } from "../models/game";

interface ErrandDrawerProps {
  offer: ErrandOffer | null;
  onAccept: () => void;
  onDecline: () => void;
  onClose: () => void;
}

export function ErrandDrawer({ offer, onAccept, onDecline, onClose }: ErrandDrawerProps) {
  const { t } = useTranslation();

  return (
    <SwipeableDrawer
      anchor="bottom"
      open={Boolean(offer)}
      onClose={onClose}
      onOpen={() => undefined}
      PaperProps={{ className: "app-drawer" }}
    >
      <div className="drawer-handle" aria-hidden="true" />
      <section className="drawer-panel" aria-labelledby="errand-title">
        <p className="drawer-eyebrow">{offer ? t(`quest.npc.role.${offer.npcRole}`) : ""}</p>
        <h2 id="errand-title">{t("errand.title")}</h2>
        <p className="drawer-closure">{t("quest.npc.offer")}</p>
        <p className="drawer-note">{t("errand.cost")}</p>
        <div className="drawer-actions">
          <Button onClick={onDecline}>{t("errand.decline")}</Button>
          <Button variant="contained" onClick={onAccept}>{t("errand.accept")}</Button>
        </div>
      </section>
    </SwipeableDrawer>
  );
}
