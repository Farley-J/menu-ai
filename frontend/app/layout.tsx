import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { PitchChrome } from "@/components/PitchChrome";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Menu Restriction Analyzer",
  description:
    "Analyse des menus en plusieurs langues selon tes restrictions alimentaires, en toute sérénité.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        {/* Guarantees palette tokens even if CSS tooling strips :root */}
        <style>{`
          :root {
            --background: #FAF7F2;
            --surface: #FFFFFF;
            --primary: #2F5D50;
            --primary-hover: #24483E;
            --accent: #D97757;
            --secondary: #A8BFA3;
            --text-primary: #252525;
            --text-secondary: #6B6B66;
            --border: #E5E0D8;
            --success: #2E7D5B;
            --warning: #D99B2B;
            --danger: #C94C4C;
            --info: #4F7CAC;
          }
          html {
            background-color: var(--background);
          }
          body {
            color: var(--text-primary);
            background-color: var(--background);
            background-image:
              radial-gradient(ellipse 70% 45% at 0% 0%, color-mix(in srgb, var(--secondary) 28%, transparent) 0%, transparent 55%),
              radial-gradient(ellipse 50% 35% at 100% 0%, color-mix(in srgb, var(--accent) 10%, transparent) 0%, transparent 50%);
            background-attachment: fixed;
            background-repeat: no-repeat;
          }
        `}</style>
        <PitchChrome>{children}</PitchChrome>
      </body>
    </html>
  );
}
