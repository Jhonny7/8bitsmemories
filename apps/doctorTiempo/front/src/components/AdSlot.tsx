import { useTranslation } from "react-i18next";

export function AdSlot() {
  const { t } = useTranslation();

  return (
    <aside className="ad-slot" aria-label={t("ads.slotLabel")}>
      <span>{t("ads.slotLabel")}</span>
      <p>{t("ads.slotDescription")}</p>
    </aside>
  );
}
