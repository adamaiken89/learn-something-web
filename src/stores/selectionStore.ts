import { create } from "zustand";

export interface TextSelection {
  text: string;
  startOffset: number;
  endOffset: number;
  range: Range | null;
}

interface SelectionState {
  showToolbar: boolean;
  showNoteEditor: boolean;
  showCardEditor: boolean;
  noteText: string;
  selection: TextSelection | null;
  pickerPos: { x: number; y: number } | null;
  selectedHighlightId: string | null;
  popoverNote: { highlightId: string; x: number; y: number } | null;
  handleTextSelection: () => void;
  updatePickerPos: (pos: { x: number; y: number }) => void;
  setSelectedHighlight: (id: string | null) => void;
  openNoteEditor: () => void;
  openCardEditor: () => void;
  setNoteText: (text: string) => void;
  closeToolbar: () => void;
  closeNoteEditor: () => void;
  closeCardEditor: () => void;
  resetSelection: () => void;
  setPopoverNote: (
    val: { highlightId: string; x: number; y: number } | null,
  ) => void;
}

export const useSelectionStore = create<SelectionState>((set) => ({
  showToolbar: false,
  showNoteEditor: false,
  showCardEditor: false,
  noteText: "",
  selection: null,
  pickerPos: null,
  selectedHighlightId: null,
  popoverNote: null,

  handleTextSelection: () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) {
      set({ showToolbar: false, selection: null });
      return;
    }
    const range = sel.getRangeAt(0);
    const text = sel.toString().trim();
    if (!text || text.length > 500) {
      set({ showToolbar: false, selection: null });
      return;
    }
    const rect = range.getBoundingClientRect();
    set({
      showToolbar: true,
      selection: { text, startOffset: 0, endOffset: 0, range },
      pickerPos: { x: rect.left + rect.width / 2, y: rect.top - 10 },
    });
  },

  updatePickerPos: (pos) => set({ pickerPos: pos }),

  setSelectedHighlight: (id) => set({ selectedHighlightId: id }),

  openNoteEditor: () => {
    set({ showToolbar: false, showNoteEditor: true, noteText: "" });
  },

  openCardEditor: () => {
    set({ showToolbar: false, showCardEditor: true });
  },

  setNoteText: (text) => set({ noteText: text }),

  closeToolbar: () => set({ showToolbar: false, selection: null }),

  closeNoteEditor: () => set({ showNoteEditor: false }),

  closeCardEditor: () => set({ showCardEditor: false }),

  resetSelection: () => {
    set({
      showToolbar: false,
      showNoteEditor: false,
      showCardEditor: false,
      noteText: "",
      selection: null,
      pickerPos: null,
    });
    window.getSelection()?.removeAllRanges();
  },

  setPopoverNote: (val) => set({ popoverNote: val }),
}));
