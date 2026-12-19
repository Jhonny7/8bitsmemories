import { useState } from "react";
import { Button } from "@mui/material";
import { useTranslation } from "react-i18next";
import { AdSlot } from "../components/AdSlot";
import { useApiHealth } from "../presenters/useApiHealth";
import { ProfileDrawer } from "./ProfileDrawer";

export function HomeView() {
  const { t } = useTranslation();
  const apiState = useApiHealth();
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <main className="page-shell">
      <header className="page-header">
        <div>
          <p className="eyebrow">{t("app.kicker")}</p>
          <h1>{t("app.title")}</h1>
          <p className="page-description">{t("app.description")}</p>
        </div>
        <Button variant="outlined" onClick={() => setProfileOpen(true)}>{t("profile.open")}</Button>
      </header>

      <section className="status-card" aria-live="polite">
        <span className={`status-indicator status-${apiState}`} aria-hidden="true" />
        <div>
          <h2>{t("api.title")}</h2>
          <p>{t(`api.${apiState}`)}</p>
        </div>
      </section>

      <AdSlot />
      <ProfileDrawer open={profileOpen} onClose={() => setProfileOpen(false)} />
    </main>
  );
}
