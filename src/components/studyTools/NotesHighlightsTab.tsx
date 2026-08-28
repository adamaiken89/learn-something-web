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
      <div className="px-4 py-8 text-center text-xs text-slate-500">{t("common.loading")}</div>
    );
  }

  if (highlights.length === 0 && notes.length === 0) {
    return (
      <div className="px-4 py-10 text-center space-y-2">
        <div className="text-2xl text-slate-600">✎</div>
        <p className="text-xs text-slate-400 max-w-[220px] mx-auto leading-relaxed">
          {t("studyTools.noNotesOrHighlights")}
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-slate-800">
      {highlights.length > 0 && (
        <section>
          <div className="sticky top-0 z-10 px-3 py-1.5 bg-slate-900/90 backdrop-blur-sm border-b border-slate-800 flex items-center gap-2">
            <span className="text-[10px] font-semibold tracking-wider uppercase text-amber-400">
              {t("studyTools.highlights")}
            </span>
            <span className="text-[10px] text-slate-500">({highlights.length})</span>
          </div>
          <div className="px-2 py-2 space-y-2">
            {highlights.map((h) => (
              <HighlightItem
                key={h.id}
                highlight={h}
                contentRef={contentRef}
                sections={sections}
                onDelete={deleteHighlight}
              />
            ))}
          </div>
        </section>
      )}

      {notes.length > 0 && (
        <section>
          <div className="sticky top-0 z-10 px-3 py-1.5 bg-slate-900/90 backdrop-blur-sm border-b border-slate-800 flex items-center gap-2">
            <span className="text-[10px] font-semibold tracking-wider uppercase text-indigo-400">
              {t("studyTools.notes")}
            </span>
            <span className="text-[10px] text-slate-500">({notes.length})</span>
          </div>
          <div className="px-2 py-2 space-y-2">
            {notes.map((n) => {
              const linkedHl = highlights.find((h) => h.id === n.highlightID);
              return (
                <NoteItem
                  key={n.id}
                  note={n}
                  linkedHighlight={linkedHl}
                  sections={sections}
                  onUpdate={updateNote}
                  onDelete={deleteNote}
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
