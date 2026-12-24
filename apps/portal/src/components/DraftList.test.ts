import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import type { GameManifest } from "@dampf/game-kit";
import DraftList from "./DraftList.astro";

const draft: GameManifest = {
  slug: "neues-spiel",
  title: "Neues Spiel",
  description: "Noch geheim",
  thumbnail: "thumbnail.png",
  controls: { keyboard: true, touch: true },
  status: "draft",
  addedAt: "2026-12-20",
  version: "0.1.0",
  changelog: [{ version: "0.1.0", date: "2026-12-20", items: ["Erste Version"] }],
};

describe("DraftList (Spec 003)", () => {
  it("PORTAL-AK-14: Test-Spiele mit Schild und Link", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(DraftList, { props: { games: [draft] } });
    expect(html).toContain("🧪 Test-Spiele (nur in der Vorschau)");
    expect(html).toContain("🧪 Test");
    expect(html).toContain('href="/games/neues-spiel/"');
  });

  it("PORTAL-AK-14: ohne Entwürfe kein Bereich", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(DraftList, { props: { games: [] } });
    expect(html).not.toContain('data-testid="drafts"');
  });
});
