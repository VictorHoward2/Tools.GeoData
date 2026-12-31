import { readFile, readFileSync, statSync } from "fs";
import { IncomingMessage, request, RequestListener, ServerResponse } from "http";
import { Server } from "https";
import { join } from "path";
import { createSecureContext, SecureContext } from "tls";
import { RequestHandler } from "express";

const activeHost = "hanca.thichtuhoc.com";
const retiredHost = "msl.svg-2m.com";
const thienBanHost = "thienban.thichtuhoc.com";
const hosts = new Set([activeHost, retiredHost, thienBanHost]);
const programData = process.env.ProgramData || "C:\\ProgramData";
function hostRoot(hostname: string) {
  return join(programData, hostname === thienBanHost ? "ThienBan" : "MusicStudyLanguage");
}
const challengePrefix = "/.well-known/acme-challenge/";

function musicStudyHostname(host?: string) {
  const hostname = host?.split(":")[0].toLowerCase();
  return hostname && hosts.has(hostname) ? hostname : undefined;
}

export function isMusicStudyHost(host?: string) {
  return Boolean(musicStudyHostname(host));
}

const certificates = new Map<string, { context?: SecureContext; signature: string; nextCheck: number }>();

export function musicStudyCertificate(host: string) {
  const hostname = musicStudyHostname(host);
  if (!hostname) return;
  const entry = certificates.get(hostname) ?? { signature: "", nextCheck: 0 };
  if (Date.now() < entry.nextCheck) return entry.context;
  entry.nextCheck = Date.now() + 10_000;
  certificates.set(hostname, entry);
  const keyPath = join(hostRoot(hostname), "certs", `${hostname}-key.pem`);
  const chainPath = join(hostRoot(hostname), "certs", `${hostname}-chain.pem`);
  try {
    const version = `${statSync(keyPath).mtimeMs}:${statSync(chainPath).mtimeMs}`;
    if (version !== entry.signature) {
      entry.context = createSecureContext({
        key: readFileSync(keyPath),
        cert: readFileSync(chainPath),
      });
      entry.signature = version;
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("Failed to load MusicStudyLanguage certificate:", error);
    }
  }
  return entry.context;
}

function serveChallenge(req: IncomingMessage, res: ServerResponse, hostname: string) {
  const challengeRoot = join(hostRoot(hostname), "acme", ".well-known", "acme-challenge");
  const path = (req.url || "").split("?")[0] || "";
  const token = path.slice(challengePrefix.length);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(token) || (req.method !== "GET" && req.method !== "HEAD")) {
    res.writeHead(404).end();
    return;
  }
  readFile(join(challengeRoot, token), (error, content) => {
    if (error) return res.writeHead(404, { "Cache-Control": "no-store" }).end();
    res.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Length": content.length,
    }).end(req.method === "HEAD" ? undefined : content);
  });
}

function serveRetiredHost(res: ServerResponse) {
  res.writeHead(410, {
    "Cache-Control": "no-store",
    "Content-Type": "text/plain; charset=utf-8",
  }).end(`Hán Ca đã chuyển sang https://${activeHost}/`);
}

export const musicStudyHttp: RequestHandler = (req, res, next) => {
  const hostname = musicStudyHostname(req.headers.host);
  if (!hostname) return next();
  if (hostname === retiredHost) return serveRetiredHost(res);
  if (req.path.startsWith(challengePrefix)) return serveChallenge(req, res, hostname);
  res.redirect(308, `https://${hostname}${req.url}`);
};

function proxyHost(req: IncomingMessage, res: ServerResponse, hostname: string) {
  const headers = { ...req.headers };
  delete headers.connection;
  delete headers.upgrade;
  headers.host = hostname;
  headers["x-forwarded-for"] = req.socket.remoteAddress ?? "";
  headers["x-forwarded-host"] = hostname;
  headers["x-forwarded-proto"] = "https";

  const upstream = request({
    host: "127.0.0.1",
    port: hostname === thienBanHost ? 8790 : 4176,
    method: req.method,
    path: req.url,
    headers,
    timeout: hostname === thienBanHost ? 15_000 : 190_000,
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
    res.end(hostname === thienBanHost
      ? "Thiên Bàn is temporarily unavailable."
      : "Hán Ca is temporarily unavailable.");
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
    const hostname = musicStudyHostname(req.headers.host);
    if (hostname) {
      if (hostname === retiredHost) return serveRetiredHost(res);
      if (req.url?.startsWith(challengePrefix)) return serveChallenge(req, res, hostname);
      return proxyHost(req, res, hostname);
    }
    for (const listener of serve) listener.call(server, req, res);
  });
  server.on("upgrade", (req, socket, head) => {
    if (isMusicStudyHost(req.headers.host)) return socket.destroy();
    for (const listener of upgrade) listener.call(server, req, socket, head);
  });
}
