import { useTranslation } from "react-i18next";

import { useHighlights } from "../../hooks/useHighlights";
import { useNotes } from "../../hooks/useNotes";
import { useHighlightsStore } from "../../stores/highlightsStore";
import { useLessonViewStore } from "../../stores/lessonViewStore";
import { useNotesStore } from "../../stores/notesStore";
import HighlightItem from "./HighlightItem";
import NoteItem from "./NoteItem";

export default function NotesHighlightsTab() {
  const { t } = useTranslation();
  const courseId = useLessonViewStore((s) => s.courseId);
  const moduleId = useLessonViewStore((s) => s.moduleId);
  const contentRef = useLessonViewStore((s) => s.contentRef);
  const sections = useLessonViewStore((s) => s.sections);

  const { highlights, loading: hlLoading } = useHighlights(courseId, moduleId);
  const { notes, loading: nLoading } = useNotes(courseId, moduleId);

  const deleteHighlight = useHighlightsStore((s) => s.remove);
  const updateNote = useNotesStore((s) => s.update);
  const deleteNote = useNotesStore((s) => s.remove);

  if (hlLoading || nLoading) {
    return (
      <div className="text-xs text-slate-500 text-center py-4">
        {t("common.loading")}
      </div>
    );
  }

  if (highlights.length === 0 && notes.length === 0) {
    return (
      <div className="text-xs text-slate-500 text-center py-4">
        {t("studyTools.noHighlights")}
      </div>
    );
  }

  return (
    <div className="space-y-3 px-3 py-2">
      {highlights.map((h) => (
        <div key={h.id} className="border border-slate-700 rounded p-2">
          <HighlightItem
            highlight={h}
            contentRef={contentRef}
            sections={sections}
            onDelete={deleteHighlight}
          />
        </div>
      ))}
      {notes.map((n) => {
        const linkedHl = highlights.find((h) => h.id === n.highlightID);
        return (
          <div key={n.id} className="border border-slate-700 rounded p-2">
            <NoteItem
              note={n}
              linkedHighlight={linkedHl}
              sections={sections}
              onUpdate={updateNote}
              onDelete={deleteNote}
            />
          </div>
        );
      })}
    </div>
  );
}
