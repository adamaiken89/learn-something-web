import { useState } from "react";
import { useTranslation } from "react-i18next";

import AITab from "./studyTools/AITab";
import BookmarksTab from "./studyTools/BookmarksTab";
import CardsTab from "./studyTools/CardsTab";
import NotesHighlightsTab from "./studyTools/NotesHighlightsTab";
import { Button } from "./ui";

type Tab = "notes-highlights" | "bookmarks" | "cards" | "ask-ai";

interface StudyToolsProps {
  onClose: () => void;
}

const TAB_ICONS: Record<Tab, string> = {
  "notes-highlights": "✎",
  bookmarks: "❑",
  cards: "▤",
  "ask-ai": "✦",
};

export default function StudyTools({ onClose }: StudyToolsProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<Tab>("notes-highlights");

  const tabs: { id: Tab; label: string }[] = [
    { id: "notes-highlights", label: t("studyTools.tabNotesHighlights") },
    { id: "bookmarks", label: t("studyTools.tabBookmarks") },
    { id: "cards", label: t("studyTools.tabCards") },
    { id: "ask-ai", label: t("studyTools.tabAskAi") },
  ];

  const body = (
    <>
      <div
        role="tablist"
        aria-label={t("studyTools.title")}
        className="flex border-b border-gray-700/70 bg-gray-900/60 shrink-0 px-1.5"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex-1 flex items-center justify-center gap-1.5 min-h-[44px] px-2 text-[11px] font-medium tracking-wide transition-colors ${
                isActive ? "text-indigo-300" : "text-gray-500 hover:text-gray-300"
              }`}
            >
              <span aria-hidden="true" className="text-sm leading-none opacity-80">
                {TAB_ICONS[tab.id]}
              </span>
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute left-2 right-2 -bottom-px h-0.5 rounded-full bg-indigo-400" />
              )}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="flex-1 overflow-y-auto min-h-0" key={activeTab}>
        {activeTab === "notes-highlights" && <NotesHighlightsTab />}
        {activeTab === "bookmarks" && <BookmarksTab />}
        {activeTab === "cards" && <CardsTab />}
        {activeTab === "ask-ai" && <AITab />}
      </div>
    </>
  );

  const header = (
    <div className="flex items-center justify-between px-3 py-2 border-b border-gray-700/70 shrink-0">
      <div className="flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
        <span className="text-[11px] font-semibold tracking-wider uppercase text-indigo-300">
          {t("studyTools.title")}
        </span>
      </div>
      <Button variant="ghost" size="sm" onClick={onClose} aria-label={t("icons.close")}>
        ✕
      </Button>
    </div>
  );

  return (
    <>
      {/* Mobile bottom sheet */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-50 flex flex-col bg-gray-900 border-t border-gray-700 rounded-t-2xl shadow-2xl max-h-[75vh] animate-slide-up safe-area-bottom">
        <div className="flex justify-center pt-2 pb-1 shrink-0">
          <span className="w-10 h-1 rounded-full bg-gray-600" />
        </div>
        {header}
        {body}
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-80 bg-gray-900 border-l border-gray-700/70 flex-col shrink-0 h-full">
        {header}
        {body}
      </aside>
    </>
  );
}
