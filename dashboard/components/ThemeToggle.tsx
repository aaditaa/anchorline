"use client";
import Icon from "./Icon";
export default function ThemeToggle() {
  return (
    <button type="button" aria-label="Toggle light or dark theme" onClick={() => {
      const r = document.documentElement; const n = r.dataset.theme === "dark" ? "light" : "dark";
      r.dataset.theme = n; try { localStorage.setItem("al-theme", n); } catch {}
    }}><Icon name="theme" />Theme</button>
  );
}
