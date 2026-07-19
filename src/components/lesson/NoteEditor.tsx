import { useTranslation } from "react-i18next";
import { useShallow } from "zustand/react/shallow";

import { useHighlightsStore } from "../../stores/highlightsStore";
import { useLessonViewStore } from "../../stores/lessonViewStore";
import { useNotesStore } from "../../stores/notesStore";
import { useSelectionStore } from "../../stores/selectionStore";
import { getTextOffset } from "./lessonHelpers";

export default function NoteEditor() {
  const { t } = useTranslation();

  const store = useSelectionStore(
    useShallow((s) => ({
      selection: s.selection,
      showNoteEditor: s.showNoteEditor,
      noteText: s.noteText,
      setNoteText: s.setNoteText,
      closeToolbar: s.closeToolbar,
      closeNoteEditor: s.closeNoteEditor,
    })),
  );
  const courseId = useLessonViewStore((s) => s.courseId);
  const moduleId = useLessonViewStore((s) => s.moduleId);
  const contentRef = useLessonViewStore((s) => s.contentRef);

  if (!store.showNoteEditor || !store.selection) return null;

  return (
    <div data-testid="note-editor" className="border-t border-slate-600 p-3">
      <p className="text-[10px] text-slate-500 mb-1.5 truncate">
        &ldquo;{store.selection.text.slice(0, 80)}
        {store.selection.text.length > 80 ? "..." : ""}&rdquo;
      </p>
      <textarea
        value={store.noteText}
        onChange={(e) => store.setNoteText(e.target.value)}
        placeholder={t("studyTools.addNote")}
        className="w-full bg-slate-700 border border-slate-600 rounded text-xs p-2 text-slate-200 placeholder-slate-500 resize-none h-16 focus:outline-none focus:border-indigo-500"
        autoFocus
      />
      <div className="flex gap-2 mt-1.5">
        <button
          onClick={() => {
            void (async () => {
              const sel = useSelectionStore.getState().selection;
              const nt = useSelectionStore.getState().noteText;
              if (!sel || !nt.trim()) return;
              const el = contentRef.current;
              const offsets = el ? getTextOffset(el, sel.range) : null;
              if (!offsets) return;
              const highlight = await useHighlightsStore
                .getState()
                .add(
                  courseId,
                  moduleId,
                  sel.text,
                  "note",
                  offsets.start,
                  offsets.end,
                );
              await useNotesStore.getState().add({
                courseID: courseId,
                moduleID: moduleId,
                content: nt.trim(),
                highlightID: highlight?.id,
              });
              store.closeToolbar();
              store.closeNoteEditor();
            })();
          }}
          disabled={!store.noteText.trim()}
          className="flex-1 py-1 text-[10px] bg-indigo-700 hover:bg-indigo-600 rounded disabled:opacity-40"
        >
          {t("studyTools.saveNote")}
        </button>
        <button
          onClick={store.closeNoteEditor}
          className="py-1 text-[10px] text-slate-400 hover:text-slate-200"
        >
          {t("common.cancel")}
        </button>
      </div>
    </div>
  );
}
