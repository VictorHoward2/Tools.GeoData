import { readFileSync, statSync } from "fs";
import { IncomingMessage, request, RequestListener, ServerResponse } from "http";
import { Server } from "https";
import { join } from "path";
import { createSecureContext, SecureContext } from "tls";
import { RequestHandler } from "express";

const hostname = "msl.svg-2m.com";
const root = join(process.env.ProgramData || "C:\\ProgramData", "MusicStudyLanguage");
const keyPath = join(root, "certs", `${hostname}-key.pem`);
const chainPath = join(root, "certs", `${hostname}-chain.pem`);
const challengePrefix = "/.well-known/acme-challenge/";
const challengeRoot = join(root, "acme", ".well-known", "acme-challenge");

export function isMusicStudyHost(host?: string) {
  return host?.split(":")[0].toLowerCase() === hostname;
}

let context: SecureContext | undefined;
let signature = "";
let nextCheck = 0;

export function musicStudyCertificate() {
  if (Date.now() < nextCheck) return context;
  nextCheck = Date.now() + 10_000;
  try {
    const version = `${statSync(keyPath).mtimeMs}:${statSync(chainPath).mtimeMs}`;
    if (version !== signature) {
      context = createSecureContext({
        key: readFileSync(keyPath),
        cert: readFileSync(chainPath),
      });
      signature = version;
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("Failed to load MusicStudyLanguage certificate:", error);
    }
  }
  return context;
}

export const musicStudyHttp: RequestHandler = (req, res, next) => {
  if (!isMusicStudyHost(req.headers.host)) return next();
  if (!req.path.startsWith(challengePrefix)) {
    res.redirect(308, `https://${hostname}${req.url}`);
    return;
  }
  const token = req.path.slice(challengePrefix.length);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(token) || !["GET", "HEAD"].includes(req.method)) {
    res.sendStatus(404);
    return;
  }
  res.setHeader("Cache-Control", "no-store");
  res.sendFile(token, { root: challengeRoot, dotfiles: "allow", cacheControl: false }, error => {
    if (error && !res.headersSent) res.sendStatus(404);
  });
};

function proxyMusicStudy(req: IncomingMessage, res: ServerResponse) {
  const headers = { ...req.headers };
  delete headers.connection;
  delete headers.upgrade;
  headers.host = hostname;
  headers["x-forwarded-for"] = req.socket.remoteAddress ?? "";
  headers["x-forwarded-host"] = hostname;
  headers["x-forwarded-proto"] = "https";

  const upstream = request({
    host: "127.0.0.1",
    port: 4176,
    method: req.method,
    path: req.url,
    headers,
    timeout: 190_000,
  }, response => {
    const responseHeaders = { ...response.headers };
    delete responseHeaders.connection;
    delete responseHeaders["keep-alive"];
    res.writeHead(response.statusCode ?? 502, {
      ...responseHeaders,
      "Strict-Transport-Security": "max-age=31536000",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    });
    response.on("error", () => res.destroy());
    response.pipe(res);
  });
  upstream.on("timeout", () => upstream.destroy());
  upstream.on("error", () => {
    if (res.headersSent) return res.destroy();
    res.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Hán Ca is temporarily unavailable.");
  });
  res.on("close", () => {
    if (!res.writableFinished) upstream.destroy();
  });
  req.pipe(upstream);
}

export function routeMusicStudy(server: Server) {
  // Run the host router before Socket.IO and the application handlers.
  const serve = server.listeners("request") as RequestListener[];
  const upgrade = server.listeners("upgrade");
  server.removeAllListeners("request");
  server.removeAllListeners("upgrade");
  server.on("request", (req, res) => {
    if (isMusicStudyHost(req.headers.host)) return proxyMusicStudy(req, res);
    for (const listener of serve) listener.call(server, req, res);
  });
  server.on("upgrade", (req, socket, head) => {
    if (isMusicStudyHost(req.headers.host)) return socket.destroy();
    for (const listener of upgrade) listener.call(server, req, socket, head);
  });
}
