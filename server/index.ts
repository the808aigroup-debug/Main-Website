import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// All GEO page routes that have their own subdirectory index.html
const GEO_ROUTES = [
  "/ai-receptionist",
  "/ai-automation",
  "/geo-ai-ranking",
  "/app-development",
  "/funnel-website-design",
  "/lead-generation",
  "/seo-local-search",
  "/youtube-content-strategy",
  "/hawaii-ai-faq",
  "/ai-for-hawaii-restaurants",
  "/ai-for-hawaii-law-firms",
  "/ai-for-hawaii-contractors",
  "/ai-for-hawaii-real-estate",
  "/ai-for-hawaii-tourism",
];

async function startServer() {
  const app = express();
  const server = createServer(app);

  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  // Step 1: Serve GEO page routes explicitly BEFORE express.static
  // This ensures /ai-receptionist serves /ai-receptionist/index.html (not SPA fallback)
  for (const route of GEO_ROUTES) {
    const slug = route.slice(1); // remove leading /
    const geoPagePath = path.join(staticPath, slug, "index.html");

    app.get(route, (_req, res) => {
      if (fs.existsSync(geoPagePath)) {
        res.sendFile(geoPagePath);
      } else {
        // Fallback to SPA if file not found
        res.sendFile(path.join(staticPath, "index.html"));
      }
    });

    // Also handle trailing slash variant
    app.get(`${route}/`, (_req, res) => {
      if (fs.existsSync(geoPagePath)) {
        res.sendFile(geoPagePath);
      } else {
        res.sendFile(path.join(staticPath, "index.html"));
      }
    });
  }

  // Step 2: Serve all other static files (assets/, home.html, etc.)
  app.use(express.static(staticPath));

  // Step 3: SPA fallback for any remaining routes (homepage React app)
  app.get("*", (_req, res) => {
    res.sendFile(path.join(staticPath, "index.html"));
  });

  const port = process.env.PORT || 3000;
  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
