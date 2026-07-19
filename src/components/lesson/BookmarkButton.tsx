import { Bookmark as BookmarkIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useBookmarks } from "../../hooks/useBookmarks";
import { useCurrentLesson } from "../../hooks/useCurrentLesson";
import { Button } from "../ui";

export default function BookmarkButton() {
  const { t } = useTranslation();
  const { course, module } = useCurrentLesson();
  const {
    hasActiveBookmark,
    activeBookmarkId,
    handleToggleBookmark,
    handleDeleteBookmark,
  } = useBookmarks(course?.id ?? "", module?.id ?? "", null);

  if (!course || !module) return null;

  return (
    <Button
      variant={hasActiveBookmark ? "toggleActive" : "toggle"}
      size="sm"
      onClick={() => {
        if (hasActiveBookmark && activeBookmarkId) {
          void handleDeleteBookmark(activeBookmarkId);
        } else {
          void handleToggleBookmark(module.name, null);
        }
      }}
      title={t("lesson.bookmarkModule")}
    >
      <BookmarkIcon
        size={14}
        fill={hasActiveBookmark ? "currentColor" : "none"}
      />{" "}
      {t("lesson.bookmark")}
    </Button>
  );
}
