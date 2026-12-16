"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import ThemeToggle from "./ThemeToggle";

const ITEMS = [
  ["/desk", "Dashboard", "grid"], ["/desk#trades", "Trades", "trades"], ["/desk#ledger", "No-trade ledger", "list"], ["/desk#sources", "Sources", "source"],
  ["/desk#amendments", "Rules", "rules"], ["/desk#cost", "Cost", "cost"], ["/desk#ops", "Activity", "activity"],
  ["/overview", "Overview", "eye"], ["/desk/committee", "Committee pack", "print"],
] as const;

export default function Sidebar() {
  const path = usePathname();
  const [hash, setHash] = useState("");
  useEffect(() => {
    const read = () => setHash(window.location.hash);
    read(); window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [path]);
  const current = path + hash;
  return (
    <nav className="side" aria-label="Sections">
      <div className="logo">ANCHORLINE</div>
      <div className="menu">Menu</div>
      {ITEMS.map(([href, label, icon]) => (
        <a key={href} href={href} className={current === href ? "on" : undefined} onClick={() => setHash(href.includes("#") ? href.slice(href.indexOf("#")) : "")}><Icon name={icon} />{label}</a>
      ))}
      <div className="foot"><ThemeToggle /></div>
    </nav>
  );
}
