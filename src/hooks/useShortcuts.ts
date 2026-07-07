import { useEffect } from "react";

import { type Shortcut, SHORTCUTS } from "../shortcuts";

type ShortcutHandlers = Record<string, () => void>;

export function useShortcuts(
  scope: Shortcut["scope"],
  handlers: ShortcutHandlers,
) {
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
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
