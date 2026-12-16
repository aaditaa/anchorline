"use client";
export default function ThemeToggle() {
  return (
    <button className="btn" aria-label="Toggle light or dark theme" onClick={() => {
      const r = document.documentElement; const n = r.dataset.theme === "light" ? "dark" : "light";
      r.dataset.theme = n; try { localStorage.setItem("al-theme", n); } catch {}
    }}>Theme</button>
  );
}
