import { useTranslation } from "react-i18next";

export default function CardsTab() {
  const { t } = useTranslation();
  return (
    <div className="text-xs text-gray-500 text-center py-4">
      {t("studyTools.loadingNotes")}
    </div>
  );
}
