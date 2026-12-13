/**
 * Cloudflare Worker + Durable Objects: „Hub“ hält alle Räume im Speicher, „FeedbackStore“
 * speichert Feedback in SQLite (Spec 004).
 */
import { CORS, Hub, route } from "./hub.ts";
import { FB_LIMITS, FeedbackService, isFeedbackPath } from "./feedback.ts";
import { SqlRepo, type SqlLike } from "./feedback-sql.ts";
import { CACHE_SECONDS, FLIGHTS_PATH, handleFlights } from "./flights.ts";
import { BOARD, BOARD_PATH, handleBoard } from "./board.ts";
import { WEATHER_CACHE_SECONDS, WEATHER_PATH, handleWeather } from "./weather.ts";

interface Namespace {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(req: Request): Promise<Response> };
}

interface Env {
  HUB: Namespace;
  FEEDBACK: Namespace;
  /** Worker-Secret (`wrangler secret put FEEDBACK_ADMIN_TOKEN`), nie im Repo */
  FEEDBACK_ADMIN_TOKEN?: string;
  /** Ort fürs echte Wetter (WL-AK-81), optional als Worker-Variablen; sonst Düsseldorf */
  WEATHER_LAT?: string;
  WEATHER_LON?: string;
}

interface CfSocket {
  accept(): void;
  send(text: string): void;
  close(code?: number, reason?: string): void;
  addEventListener(type: "message", fn: (e: { data: unknown }) => void): void;
  addEventListener(type: "close" | "error", fn: () => void): void;
}
declare const WebSocketPair: { new (): { 0: CfSocket; 1: CfSocket } };

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === "/") return new Response("Dampf-Raum-Server", { status: 200 });
    // Flugverkehr Düsseldorf fürs Wichtelhaus; Cloudflare speichert die Quelle kurz zwischen,
    // so wird adsb.lol höchstens alle 20 s gefragt – für alle Spieler gemeinsam
    if (url.pathname === FLIGHTS_PATH) {
      const r = await handleFlights(
        (u) =>
          fetch(u, {
            headers: { "User-Agent": "Mozilla/5.0 (compatible; kids-game-flight-widget)" },
            cf: { cacheTtl: CACHE_SECONDS, cacheEverything: true },
          } as RequestInit),
        // Strecken: adsbdb.com, je Flugnummer, ebenfalls kurz zwischengespeichert
        (u) =>
          fetch(u, {
            headers: { "User-Agent": "Mozilla/5.0 (compatible; kids-game-flight-widget)" },
            cf: { cacheTtl: 3600, cacheEverything: true },
          } as RequestInit),
      );
      return new Response(r.body, { status: r.status, headers: r.headers });
    }
    // Echtes Wetter für „Die Gestrandeten“ (WL-AK-81)
    if (url.pathname === WEATHER_PATH) {
      const num = (v?: string) => (v && Number.isFinite(Number(v)) ? Number(v) : undefined);
      const r = await handleWeather(
        (u) =>
          fetch(u, {
            cf: { cacheTtl: WEATHER_CACHE_SECONDS, cacheEverything: true },
          } as RequestInit),
        Date.now(),
        { lat: num(env.WEATHER_LAT), lon: num(env.WEATHER_LON) },
      );
      return new Response(r.body, { status: r.status, headers: r.headers });
    }
    // Flugtafel für den Computer des Hügel-Wichtels (WL-AK-96)
    if (url.pathname === BOARD_PATH) {
      const ua = { "User-Agent": "Mozilla/5.0 (compatible; kids-game-flight-widget)" };
      const r = await handleBoard(
        (u) =>
          fetch(u, {
            headers: ua,
            cf: { cacheTtl: BOARD.cacheSeconds, cacheEverything: true },
          } as RequestInit),
        (u) =>
          fetch(u, { headers: ua, cf: { cacheTtl: 3600, cacheEverything: true } } as RequestInit),
      );
      return new Response(r.body, { status: r.status, headers: r.headers });
    }
    if (isFeedbackPath(url.pathname))
      return env.FEEDBACK.get(env.FEEDBACK.idFromName("feedback")).fetch(req);
    const r = route(url.pathname);
    if (!r) return new Response("Nicht gefunden", { status: 404 });
    if (r.kind === "list") return env.HUB.get(env.HUB.idFromName("hub")).fetch(req);
    if (req.headers.get("Upgrade") !== "websocket")
      return new Response("WebSocket erwartet", { status: 426 });
    return env.HUB.get(env.HUB.idFromName("hub")).fetch(req);
  },
};

export class Hub_DO {
  hub = new Hub();
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const r = route(url.pathname)!;
    if (r.kind === "list") return new Response(JSON.stringify(this.hub.list()), { headers: CORS });
    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    server.accept();
    const conn = {
      send: (t: string) => server.send(t),
      close: (c?: number, why?: string) => server.close(c, why),
    };
    server.addEventListener("message", (e) => this.hub.message(conn, String(e.data)));
    const gone = () => this.hub.disconnect(conn);
    server.addEventListener("close", gone);
    server.addEventListener("error", gone);
    // Wiederverbinden (WL-AK-60): Gastgeber mit Raum-Code und Token, Gäste mit Geräte-Schlüssel
    const q = url.searchParams;
    if (r.kind === "host") this.hub.host(conn, { code: q.get("resume"), token: q.get("token") });
    else this.hub.join(conn, r.code, q.get("key"));
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }
}
export { Hub_DO as Hub };

/** Feedback-Speicher (Spec 004): ein Objekt für alles Feedback, SQLite im Durable Object */
export class FeedbackStore {
  service: FeedbackService;
  constructor(state: { storage: { sql: SqlLike } }, env: Env) {
    this.service = new FeedbackService(new SqlRepo(state.storage.sql), {
      adminToken: env.FEEDBACK_ADMIN_TOKEN,
    });
  }
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const len = Number(req.headers.get("Content-Length") ?? 0);
    const body =
      len > FB_LIMITS.bytes || req.method === "GET" || req.method === "OPTIONS"
        ? ""
        : await req.text();
    const res = this.service.handle({
      method: req.method,
      path: url.pathname,
      query: url.searchParams,
      header: (n) => req.headers.get(n),
      body,
      ip: req.headers.get("CF-Connecting-IP") ?? "",
    });
    return new Response(res.body || null, { status: res.status, headers: res.headers });
  }
}
