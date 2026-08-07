import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ModuleMeta } from "../../lib/types";
import { useSettingsStore } from "../../stores/settingsStore";
import NotesHighlightsTab from "../studyTools/NotesHighlightsTab";
import { toggleVariants } from "../ui/variants/toggle";
import NavigationAITab from "./NavigationAITab";
import NavigationSectionsTab from "./NavigationSectionsTab";

interface NavigationPanelProps {
  courseId: string;
  moduleId: string;
  moduleName: string;
  modules: ModuleMeta[];
  onScrollToSection: (sectionId: string) => void;
  onModuleSelect: (mod: ModuleMeta, sectionID?: string) => void;
}

export default function NavigationPanel({
  courseId,
  moduleId,
  moduleName,
  modules,
  onScrollToSection,
  onModuleSelect,
}: NavigationPanelProps) {
  const { t } = useTranslation();
  const rightPanel = useSettingsStore((s) => s.rightPanel);
  const setRightPanel = useSettingsStore((s) => s.setRightPanel);

  return (
    <div data-testid="navigation-panel" className="flex flex-col h-full">
      <div className="shrink-0 flex items-stretch border-b border-slate-700 min-h-[44px]">
        {(["sections", "ai", "notes"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setRightPanel(tab)}
            className={`flex-1 text-xs font-semibold py-2 px-2 transition-colors ${
              rightPanel === tab
                ? "text-indigo-300 border-b-2 border-indigo-500 bg-indigo-900/20"
                : "text-slate-200 hover:text-white hover:bg-slate-700/30"
            }`}
          >
            {tab === "sections" && t("lesson.sections")}
            {tab === "ai" && "AI+Ask"}
            {tab === "notes" && "Notes"}
          </button>
        ))}
        <button
          onClick={() => setRightPanel(false)}
          className={`px-2 ${toggleVariants({ active: true })}`}
        >
          <ChevronRight size={14} />
        </button>
      </div>

      {rightPanel === "sections" && (
        <NavigationSectionsTab
          courseId={courseId}
          moduleId={moduleId}
          moduleName={moduleName}
          modules={modules}
          onScrollToSection={onScrollToSection}
          onModuleSelect={onModuleSelect}
        />
      )}

      {rightPanel === "ai" && <NavigationAITab />}

      {rightPanel === "notes" && (
        <div className="overflow-y-auto flex-1">
          <NotesHighlightsTab />
        </div>
      )}
    </div>
  );
}
