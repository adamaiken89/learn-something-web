import { create } from "zustand";

import { getStored, store } from "./storageUtils";

export type PomodoroStatus = "idle" | "running" | "paused";
export type PomodoroMode = "focus" | "shortBreak" | "longBreak";

const FOCUS_TIME = 25 * 60;

interface PomodoroState {
  status: PomodoroStatus;
  mode: PomodoroMode;
  remaining: number;
  intervalId: ReturnType<typeof setInterval> | null;
  completedSessions: number;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  reset: () => void;
}

export const usePomodoroStore = create<PomodoroState>((set, get) => {
  const tick = () => {
    const s = get();
    if (s.status !== "running" || s.remaining <= 0) {
      if (s.intervalId) clearInterval(s.intervalId);
      if (s.remaining <= 0 && s.status === "running") {
        const newCount = s.completedSessions + 1;
        store("coursereader-pomodoro-count", newCount);
        if (
          typeof Notification !== "undefined" &&
          Notification.permission === "granted"
        ) {
          new Notification("Pomodoro complete!");
        }
        set({
          status: "idle",
          mode: "focus",
          remaining: FOCUS_TIME,
          intervalId: null,
          completedSessions: newCount,
        });
      }
      return;
    }
    set({ remaining: s.remaining - 1 });
  };

  return {
    status: "idle",
    mode: "focus",
    remaining: FOCUS_TIME,
    intervalId: null,
    completedSessions: getStored<number>("coursereader-pomodoro-count", 0),

    start: () => {
      if (
        typeof Notification !== "undefined" &&
        Notification.permission === "default"
      ) {
        void Notification.requestPermission();
      }
      const id = setInterval(tick, 1000);
      set({
        status: "running",
        remaining: FOCUS_TIME,
        mode: "focus",
        intervalId: id,
      });
    },

    pause: () => {
      const s = get();
      if (s.intervalId) clearInterval(s.intervalId);
      set({ status: "paused", intervalId: null });
    },

    resume: () => {
      const id = setInterval(tick, 1000);
      set({ status: "running", intervalId: id });
    },

    stop: () => {
      const s = get();
      if (s.intervalId) clearInterval(s.intervalId);
      set({
        status: "idle",
        remaining: FOCUS_TIME,
        mode: "focus",
        intervalId: null,
      });
    },

    reset: () => {
      const s = get();
      if (s.intervalId) clearInterval(s.intervalId);
      set({
        status: "idle",
        remaining: FOCUS_TIME,
        mode: "focus",
        intervalId: null,
      });
    },
  };
});
