import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: { default: "Learn Something", template: "%s · Learn Something" },
  description: "Course reader with spaced repetition — read, quiz, remember.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Learn Something" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#16161e" },
    { media: "(prefers-color-scheme: light)", color: "#faf9f7" },
  ],
};

const themeInit = `try{var s=JSON.parse(localStorage.getItem("learn-settings")||"{}").state||{};document.documentElement.dataset.theme=s.theme||"dark";}catch(e){document.documentElement.dataset.theme="dark";}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="min-h-dvh bg-bg text-fg">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
