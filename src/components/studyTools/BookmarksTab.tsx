import { useTranslation } from "react-i18next";

export default function BookmarksTab() {
  const { t } = useTranslation();
  return (
    <div className="text-xs text-gray-500 text-center py-4">
      {t("studyTools.loadingBookmarks")}
    </div>
  );
}
