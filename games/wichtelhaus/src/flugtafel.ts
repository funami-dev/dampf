/**
 * Flugtafel Düsseldorf als eigene Seite (Spec Wichtelhaus, WH-AK-31):
 * dieselbe Tafel wie auf dem Dachboden, fensterfüllend, alle 30 s neu.
 */
import { debugEnabled } from "./debug.ts";
import { createBoard, type BoardReply } from "./ui/board.ts";

const BOARD_URL = debugEnabled
  ? (new URLSearchParams(location.search).get("board") ?? "")
  : ((import.meta.env.VITE_BOARD_URL as string | undefined) ?? "");

const view = createBoard(() => {}, "../");
document.body.append(view.el);

/** Test-Hook: gestellte Antwort (undefined = echt abfragen) */
let stub: BoardReply | null | undefined;
let reply: BoardReply | null = null;

async function load(): Promise<BoardReply | null> {
  if (stub !== undefined) return stub;
  if (!BOARD_URL) return null;
  try {
    const r = await fetch(BOARD_URL, { cache: "no-store" });
    if (!r.ok) return null;
    const j = (await r.json()) as BoardReply;
    return j && Array.isArray(j.arrivals) && Array.isArray(j.departures) ? j : null;
  } catch {
    return null;
  }
}
async function refresh() {
  reply = await load();
  view.show(reply, Date.now());
}
view.show(null, Date.now());
void refresh();
window.setInterval(() => void refresh(), 30_000);
// Uhr läuft auch zwischen den Abfragen weiter
window.setInterval(() => view.show(reply, Date.now()), 10_000);

// echter Vollbildmodus, nur wo der Browser ihn kann
if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
  const fs = document.createElement("button");
  fs.type = "button";
  fs.className = "wh-btn";
  fs.textContent = "⛶ Vollbild";
  fs.addEventListener("click", () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  });
  view.el.querySelector("header")!.append(fs);
}

if (debugEnabled) {
  window.__dampf = {
    state: () => ({ live: !!reply?.live }),
    setBoard: (r: unknown) => {
      stub = r as BoardReply | null;
      reply = stub;
      view.show(reply, Date.now());
    },
  } as unknown as typeof window.__dampf;
}
