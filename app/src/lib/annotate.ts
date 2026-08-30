/**
 * Text-quote anchoring for highlights: a highlight is stored as
 * { text, prefix, suffix } — robust across re-renders, unlike offsets.
 */
export interface Anchor {
  text: string;
  prefix: string;
  suffix: string;
}

const CONTEXT = 32;

/** Capture an anchor from a DOM Range that lives inside `root`. */
export function captureAnchor(range: Range, root: HTMLElement): Anchor | null {
  const text = range.toString();
  if (!text.trim()) return null;

  const prefixFrom = (node: Node | null, offset: number) => {
    if (!node || node.nodeType !== Node.TEXT_NODE) return "";
    const t = node.textContent ?? "";
    return t.slice(Math.max(0, offset - CONTEXT), offset);
  };
  const suffixFrom = (node: Node | null, offset: number) => {
    if (!node || node.nodeType !== Node.TEXT_NODE) return "";
    const t = node.textContent ?? "";
    return t.slice(offset, offset + CONTEXT);
  };

  return {
    text,
    prefix: prefixFrom(range.startContainer, range.startOffset),
    suffix: suffixFrom(range.endContainer, range.endOffset),
  };
}

interface Markable extends Anchor {
  id: string;
  color: string;
}

interface CharRef {
  node: Text;
  offset: number;
}

function buildMap(root: HTMLElement): { full: string; map: CharRef[] } {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      const parent = n.parentElement;
      if (!parent || ["SCRIPT", "STYLE", "MARK"].includes(parent.tagName)) return NodeFilter.FILTER_REJECT;
      return n.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  let full = "";
  const map: CharRef[] = [];
  let node: Text | null;
  while ((node = walker.nextNode() as Text | null)) {
    const value = node.textContent ?? "";
    for (let i = 0; i < value.length; i++) map.push({ node, offset: i });
    full += value;
  }
  return { full, map };
}

function markRange(map: CharRef[], start: number, end: number, id: string, color: string) {
  if (end <= start || end > map.length) return false;
  const r = document.createRange();
  r.setStart(map[start].node, map[start].offset);
  r.setEnd(map[end - 1].node, map[end - 1].offset + 1);
  const mark = document.createElement("mark");
  mark.className = "hl";
  mark.dataset.id = id;
  mark.style.background = color;
  try {
    mark.appendChild(r.extractContents());
    r.insertNode(mark);
    return true;
  } catch {
    return false;
  }
}

/** Render stored highlights into the DOM. Returns count applied. */
export function applyHighlights(root: HTMLElement, highlights: Markable[]): number {
  root.querySelectorAll("mark.hl[data-id]").forEach((m) => m.replaceWith(...m.childNodes));
  const taken: Array<[number, number]> = [];
  let applied = 0;
  for (const hl of highlights) {
    const { full, map } = buildMap(root);
    const pattern = `${hl.prefix}${hl.text}${hl.suffix}`;
    const candidates: number[] = [];
    if (hl.prefix || hl.suffix) {
      let from = 0;
      for (;;) {
        const i = full.indexOf(pattern, from);
        if (i === -1) break;
        candidates.push(i + hl.prefix.length);
        from = i + 1;
      }
    }
    if (!candidates.length) {
      let from = 0;
      for (;;) {
        const i = full.indexOf(hl.text, from);
        if (i === -1) break;
        candidates.push(i);
        from = i + 1;
      }
    }
    for (const start of candidates) {
      const end = start + hl.text.length;
      if (taken.some(([a, b]) => start < b && end > a)) continue;
      if (markRange(map, start, end, hl.id, hl.color)) {
        taken.push([start, end]);
        applied++;
        break;
      }
    }
  }
  return applied;
}

export const HIGHLIGHT_COLORS: Record<string, string> = {
  yellow: "rgba(255, 213, 0, 0.4)",
  green: "rgba(97, 197, 84, 0.35)",
  blue: "rgba(66, 133, 244, 0.3)",
  pink: "rgba(233, 30, 99, 0.25)",
};
