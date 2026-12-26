import React, { useCallback, useState } from "react";
import NewLayout from "./components/modern/NewLayout";
import RetroApp from "./App";

type ViewMode = "modern" | "retro";

const viewFromUrl = (): ViewMode => {
  const v = new URLSearchParams(window.location.search).get("view");
  return v === "retro" ? "retro" : "modern";
};

export default function App() {
  const [view, setView] = useState<ViewMode>(viewFromUrl);

  const updateView = useCallback((v: ViewMode) => {
    setView(v);
    const url = new URL(window.location.href);
    if (v === "retro") {
      url.searchParams.set("view", "retro");
    } else {
      url.searchParams.delete("view");
    }
    window.history.replaceState({}, "", url);
  }, []);

  return view === "retro" ? (
    <RetroApp onSwitchToModern={() => updateView("modern")} />
  ) : (
    <NewLayout onSwitchToRetro={() => updateView("retro")} />
  );
}
