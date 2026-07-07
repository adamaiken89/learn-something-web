import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "../ui";

export default function DangerSection() {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);

  const handleClear = async () => {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 5000);
      return;
    }
    const { getSupabase } = await import("../../lib/supabase");
    const sb = getSupabase();
    if (sb) {
      await sb.from("user_progress").delete().neq("id", "none");
      await sb.from("highlights").delete().neq("id", "none");
      await sb.from("notes").delete().neq("id", "none");
      await sb.from("bookmarks").delete().neq("id", "none");
      await sb.from("srs_cards").delete().neq("id", "none");
      await sb.from("user_cards").delete().neq("id", "none");
      await sb.from("study_sessions").delete().neq("id", "none");
    }
    window.location.reload();
  };

  return (
    <section className="bg-red-900/30 border border-red-800 rounded-xl p-6 mb-6">
      <h3 className="text-lg font-semibold mb-2 text-red-400">
        {t("settings.dangerZone")}
      </h3>
      <div className="space-y-4">
        <div>
          <p className="text-sm text-gray-400 mb-4">
            {t("settings.clearDataDesc")}
          </p>
          <Button variant="danger" size="lg" onClick={() => void handleClear()}>
            {confirming
              ? t("settings.confirmClearData")
              : t("settings.clearAllData")}
          </Button>
        </div>
      </div>
    </section>
  );
}
