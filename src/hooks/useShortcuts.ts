import { useEffect } from "react";

import { type Shortcut, SHORTCUTS } from "../shortcuts";

type ShortcutHandlers = Record<string, () => void>;

function isInputTarget(el: EventTarget | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    el.isContentEditable
  );
}

export function useShortcuts(
  scope: Shortcut["scope"],
  handlers: ShortcutHandlers,
) {
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      // Don't hijack typing in input fields (browser concern, not desktop Electron)
      if (isInputTarget(e.target)) return;

      const mod = e.metaKey || e.ctrlKey;
      for (const s of SHORTCUTS) {
        if (s.scope !== scope) continue;
        const matchMod = s.mod ? mod : !mod;
        if (matchMod && e.key === s.key) {
          const handler = handlers[s.id];
          if (handler) {
            e.preventDefault();
            handler();
            return;
          }
        }
      }
    };
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, [scope, handlers]);
}
