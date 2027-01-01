import type { Metadata } from "next";
import { Suspense } from "react";
import { GameProvider } from "@/runtime/game-context";
import { SettingsProvider } from "@/runtime/settings-context";
import { ControllerLayer } from "@/components/settings";
import { GameShell } from "@/components/ui";
import "@fontsource-variable/noto-serif";
import "./globals.css";
import "./bestiary.css";
import "./arena.css";
import "./farm.css";
import "./combat.css";
import "./nikola.css";
import "./ares.css";
import "./moonlight.css";
import "./summon.css";
import "./shop.css";
import "./controls.css";
import "./dungeon.css";
import "./mirage.css";
import "./quests.css";
import "./unrecorded.css";
import "./stories.css";
import "./chronicles.css";
import "./academy.css";
import "./fortress.css";
import "./blacksmith.css";
import "./garden.css";
import "./vertosse.css";
import "./agony.css";
import "./profiles.css";
import "./skill-copy.css";
import "./equipment-ui.css";
import "./brand.css";
import "./progression.css";
import "./combat-menus.css";
import "./skill-upgrade.css";
import "./rateup.css";
import "./training.css";
import "./home.css";
export const metadata: Metadata = {
  title: "The Prisma Origin",
  description:
    "Một hành trình RPG cổ điển. Những người đồng hành, những mảnh Prisma và lời hứa từ phương Bắc.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>
        <Suspense fallback={<div className="loading">Đang mở hành trình…</div>}>
          <GameProvider>
            <SettingsProvider>
              <GameShell>
                <Suspense
                  fallback={
                    <div className="loading">Đang mở trang hành trình…</div>
                  }
                >
                  {children}
                </Suspense>
              </GameShell>
              <ControllerLayer />
            </SettingsProvider>
          </GameProvider>
        </Suspense>
      </body>
    </html>
  );
}
