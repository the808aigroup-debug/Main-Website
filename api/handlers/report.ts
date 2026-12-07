import { reportPage } from "../../server/ai-visibility/http";

export default async function handler(req: any, res: any) {
  const id = String(req.query?.id || "");
  const page = await reportPage(id);
  res.status(page.status);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", page.status === 200 && (id === "sample" || id === "sample-chatgpt") ? "public, max-age=300" : "no-store");
  res.send(page.html);
}
