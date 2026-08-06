import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { AuthButtons } from "../components/auth/Auth";
import BackToCourseList from "../components/BackToCourseList";
import { useSettingsStore } from "../stores/settingsStore";
import { useViewStore } from "../stores/viewStore";

interface PageHeaderProps {
  onBack?: () => void;
  backLabel?: string;
  title?: string;
  center?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  toolbar?: ReactNode;
  hideHeaderActions?: boolean;
  collapsed?: boolean;
}

export default function PageHeader({
  onBack,
  backLabel,
  title,
  center,
  actions,
  children,
  toolbar,
  hideHeaderActions,
  collapsed,
}: PageHeaderProps) {
  const { t } = useTranslation();
  const push = useViewStore((s) => s.push);
  const views = useViewStore((s) => s.views);
  const focusMode = useSettingsStore((s) => s.focusMode);
  const lastView = views[views.length - 1];

  return (
    <header
      className={`relative z-40 bg-slate-800/80 border-b border-slate-700/50 backdrop-blur-sm shrink-0 min-h-7 flex flex-col ${collapsed ? "" : ""}`}
    >
      {!focusMode && (
        <div
          className={`px-2 md:px-4 py-1 md:py-2 flex items-center gap-1 md:gap-3 overflow-x-auto flex-nowrap header-collapsible ${collapsed ? "collapsed" : ""}`}
        >
          <div className="flex items-center gap-1 md:gap-3 min-w-0 shrink">
            <div className={onBack ? "hidden md:block" : ""}>
              <BackToCourseList />
            </div>
            <div className="hidden md:block h-4 w-px bg-slate-600" />
            {onBack && (
              <>
                <button
                  onClick={onBack}
                  aria-label={backLabel ?? t("common.back")}
                  className="text-slate-200 hover:text-white transition-colors text-sm shrink-0 leading-none -ml-2 md:ml-0 min-w-[44px] min-h-[44px] flex items-center gap-1.5 px-1.5"
                >
                  <span className="text-base">←</span>
                  <span className="hidden sm:inline truncate max-w-[100px] inline-block align-bottom">
                    {backLabel ?? t("common.back")}
                  </span>
                </button>
                <div className="hidden md:block h-4 w-px bg-slate-600" />
              </>
            )}
            {title && (
              <span className="text-sm font-medium text-slate-200 truncate">
                {title}
              </span>
            )}
          </div>

          {center && (
            <div className="md:absolute md:left-1/2 md:-translate-x-1/2 md:z-50 min-w-0 shrink">
              {center}
            </div>
          )}

          {actions && (
            <div className="ml-auto flex items-center gap-1.5">{actions}</div>
          )}

          {!hideHeaderActions && !actions && (
            <div className="ml-auto flex items-center gap-1.5">
              {(lastView?.type === "courseList" ||
                lastView?.type === "moduleList") && (
                <button
                  onClick={() => push({ type: "dashboard" })}
                  className="hidden sm:inline-flex px-3 py-1.5 text-sm bg-slate-700/50 hover:bg-slate-700 rounded-lg transition-colors"
                  title={t("dashboard.title")}
                >
                  {t("icons.stats")}
                </button>
              )}
              <button
                onClick={() => push({ type: "bookmarks" })}
                className="hidden sm:inline-flex px-3 py-1.5 text-sm bg-slate-700/50 hover:bg-slate-700 rounded-lg transition-colors"
              >
                {t("common.bookmarks")}
              </button>
              <button
                onClick={() => push({ type: "settings" })}
                className="hidden sm:inline-flex px-3 py-1.5 text-sm bg-slate-700/50 hover:bg-slate-700 rounded-lg transition-colors"
              >
                {t("common.settings")}
              </button>
              <div className="hidden sm:block h-4 w-px bg-slate-600" />
              <AuthButtons />
            </div>
          )}

          {children}
        </div>
      )}
      {toolbar && <div>{toolbar}</div>}
    </header>
  );
}
