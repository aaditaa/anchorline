import "./globals.css";
import type { Metadata, Viewport } from "next";
import Palette from "@/components/Palette";
import ThemeToggle from "@/components/ThemeToggle";

export const metadata: Metadata = { title: "Anchorline Capital — pilot", description: "Autonomous news-driven paper-trading pilot", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("al-theme");if(t)document.documentElement.dataset.theme=t}catch(e){}` }} />
        {children}
        <Palette />
        <div className="noprint" style={{ position: "fixed", right: 12, bottom: 12, zIndex: 10 }}><ThemeToggle /></div>
      </body>
    </html>
  );
}
