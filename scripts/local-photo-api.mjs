import { GET as photos } from "../api/photos.js";
import { GET as preview } from "../api/photo-preview.js";
import { GET as portfolio } from "../api/portfolio-photos.js";

// This plugin runs only inside the local Node server. Credentials never reach Vite's client bundle.
export function localPhotoApi() {
  return {
    name: "local-photo-api",
    configureServer(server) {
      // Read credentials only for the local dev server, never for builds.
      for (const file of [".env.local", ".env.photos.local"]) {
        try {
          process.loadEnvFile(file);
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
      }
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, "http://localhost");
        if (
          ![
            "/api/photos",
            "/api/photo-preview",
            "/api/portfolio-photos",
          ].includes(url.pathname)
        )
          return next();
        if (!["GET", "HEAD"].includes(req.method)) {
          res.writeHead(405);
          return res.end("Method not allowed");
        }
        try {
          const response = url.pathname === "/api/portfolio-photos"
            ? await portfolio()
            : url.pathname === "/api/photos"
              ? await photos()
              : await preview(new Request(url));
          res.writeHead(response.status, {
            "Content-Type":
              response.headers.get("content-type") || "application/json",
            "Cache-Control": "no-cache",
          });
          res.end(
            req.method === "HEAD"
              ? undefined
              : Buffer.from(await response.arrayBuffer()),
          );
        } catch {
          res.writeHead(503, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              error: "The live photo library is temporarily unavailable.",
            }),
          );
        }
      });
    },
  };
}
