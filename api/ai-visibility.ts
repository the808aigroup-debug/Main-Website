import { postVisibility } from "../server/ai-visibility/http";

export const config = { maxDuration: 60 };

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }
  if (!sameOrigin(req)) return res.status(403).json({ ok: false, error: "forbidden" });
  const body = typeof req.body === "string" ? safeParse(req.body) : req.body || {};
  const result = await postVisibility(body, {
    origin: requestOrigin(req),
    rateLimitKey: clientKey(req),
  });
  return res.status(result.status).json(result.json);
}

function sameOrigin(req: any): boolean {
  const origin = req.headers?.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

function requestOrigin(req: any): string {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!host) return "";
  const proto = req.headers["x-forwarded-proto"] || "https";
  return `${proto}://${host}`;
}

function clientKey(req: any): string {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return forwarded || "local";
}

function safeParse(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}
