"use client";

import { useAuth } from "@/stores/auth";
import { useSettings, type FocusAuto, type ThemeName, type WidthName, type UiLanguage } from "@/stores/settings";
import { useTranslation } from "react-i18next";

const THEMES: Array<{ id: ThemeName; key: string }> = [
  { id: "dark", key: "settings.dark" },
  { id: "light", key: "settings.light" },
  { id: "sepia", key: "settings.sepia" },
  { id: "nord", key: "settings.nord" },
  { id: "monokai", key: "settings.monokai" },
  { id: "dracula", key: "settings.dracula" },
  { id: "tokyo-night", key: "settings.tokyoNight" },
  { id: "catppuccin", key: "settings.catppuccin" },
  { id: "gruvbox", key: "settings.gruvbox" },
];

const WIDTHS: Array<{ id: WidthName; key: string }> = [
  { id: "narrow", key: "settings.narrow" },
  { id: "standard", key: "settings.standard" },
  { id: "wide", key: "settings.wide" },
];

const LANGUAGES: Array<{ id: UiLanguage; label: string }> = [
  { id: "en", label: "English" },
  { id: "zh-HK", label: "中文（香港）" },
];

export function SettingsPanel() {
  const settings = useSettings();
  const set = useSettings((s) => s.set);
  const { t } = useTranslation();

  return (
    <div className="max-w-xl space-y-6">
      <Section title={t("settings.theme")}>
        <div className="flex flex-wrap gap-2">
          {THEMES.map((th) => (
            <button
              key={th.id}
              onClick={() => set({ theme: th.id })}
              className={`rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${
                settings.theme === th.id ? "bg-accent text-accent-fg" : "border border-line text-muted hover:bg-hover"
              }`}
            >
              {t(th.key)}
            </button>
          ))}
        </div>
      </Section>

      <Section title={t("settings.language")}>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              onClick={() => set({ language: l.id })}
              className={`rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${
                settings.language === l.id ? "bg-accent text-accent-fg" : "border border-line text-muted hover:bg-hover"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </Section>

      <Section title={t("settings.reading")}>
        <div className="space-y-4">
          <Row label={t("settings.fontSize", { size: settings.fontSize })}>
            <input
              type="range"
              min={14}
              max={26}
              step={1}
              value={settings.fontSize}
              onChange={(e) => set({ fontSize: Number(e.target.value) })}
              className="w-40 accent-[var(--accent)]"
            />
          </Row>
          <Row label={t("settings.textWidth")}>
            <div className="flex gap-2">
              {WIDTHS.map((w) => (
                <button
                  key={w.id}
                  onClick={() => set({ width: w.id })}
                  className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                    settings.width === w.id ? "bg-accent text-accent-fg" : "border border-line text-muted hover:bg-hover"
                  }`}
                >
                  {t(w.key)}
                </button>
              ))}
            </div>
          </Row>
          <Row label={t("settings.typeface")}>
            <div className="flex gap-2">
              {(["serif", "sans"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => set({ readerFont: f })}
                  className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                    settings.readerFont === f ? "bg-accent text-accent-fg" : "border border-line text-muted hover:bg-hover"
                  }`}
                  style={{ fontFamily: f === "serif" ? "var(--font-serif)" : "var(--font-sans)" }}
                >
                  {t(f === "serif" ? "settings.serif" : "settings.sans")}
                </button>
              ))}
            </div>
          </Row>
        </div>
      </Section>

      <Section title={t("settings.focusMode")}>
        <p className="mb-3 text-[13px] text-muted">{t("settings.focusDesc")}</p>
        <Row label={t("settings.focusAuto")}>
          <div className="flex gap-1.5">
            {(["off", "lesson"] as FocusAuto[]).map((v) => (
              <button
                key={v}
                onClick={() => set({ focusAuto: v })}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  settings.focusAuto === v ? "bg-accent text-accent-fg" : "border border-line text-muted hover:bg-hover"
                }`}
              >
                {v === "off" ? t("settings.focusAutoOff") : t("settings.focusAutoLesson")}
              </button>
            ))}
          </div>
        </Row>
        <div className="mt-3">
          <Row label={t("settings.focusState")}>
            <button
              onClick={() => set({ focusMode: !settings.focusMode })}
              className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-colors ${
                settings.focusMode ? "bg-accent text-accent-fg" : "border border-line text-muted hover:bg-hover"
              }`}
            >
              {settings.focusMode ? t("settings.on") : t("settings.off")}
            </button>
          </Row>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-elev p-5">
      <h2 className="mb-4 text-[14px] font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[13.5px] text-muted">{label}</span>
      {children}
    </div>
  );
}
