import type { Metadata } from "next";
import { SettingsPanel } from "@/components/SettingsPanel";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="pt-6">
      <header className="mb-6">
        <h1 className="text-[24px] font-bold tracking-tight">Settings</h1>
      </header>
      <SettingsPanel />
    </div>
  );
}
