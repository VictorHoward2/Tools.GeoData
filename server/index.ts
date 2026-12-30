process.env.SUB_LOG_FOLDER = "web-server";

import { ENV, helmetConfig, packageJson } from "./src/config";
import express, { Express } from "express";
import { connectDB } from "./src/db";
import { initRouters } from "./src/route";
import cors from "cors";
import bodyParser from "body-parser";
import cluster from "cluster";
import {
  BackupService,
  LoggerService,
  MailServiceHandler,
  SeriDataLatestService,
  SocketService,
} from "./src/services";
import { Server } from "socket.io";
import { limit, requireSocketAuth } from "./src/middlewares";
import https from "https";
import http from "http";
import tls from "tls";
import { isMusicStudyHost, musicStudyCertificate, musicStudyHttp, routeMusicStudy } from "./src/musicStudyProxy";
import { runDbInit } from "./src/db/migration";
import ejs from "ejs";
import { readFileSync } from "fs";
import cookieParser from "cookie-parser";
import compression from "compression";
import { setupPrimary, createAdapter } from "@socket.io/cluster-adapter";
import { resolvePath } from "./src/utils";
import helmet from "helmet";
import { seriDataControllerInstance } from "./src/controllers";

const corsOptions = {
  origin: ENV.CORS_ORIGIN,
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Access-Control-Allow-Methods",
    "Access-Control-Request-Headers",
  ],
  enablePreflight: true,
  credentials: true,
};

if (cluster.isPrimary) {
  const idxToWorkerId: Record<number, number> = {};
  const maxWorkers = ENV.MAX_INSTANCE;

  const findWorkerIdx = (): number => {
    // Find the smallest free slot
    for (let i = 0; i < maxWorkers; ++i) {
      if (idxToWorkerId[i] == null) return i;
    }
    return 0;
  };

  for (let i = 0; i < maxWorkers; i++) {
    const idx = findWorkerIdx();
    const worker = cluster.fork({ WORKER_INDEX: String(idx) });
    idxToWorkerId[idx] = worker.id;
  }

  if (ENV.CALL_INIT_DB) {
    runDbInit();
  }

  const logger = LoggerService.instance;
  Object.values(cluster.workers ?? {}).forEach((worker) => {
    if (worker != null) {
      worker.on("online", () => {
        logger.info(`Worker ${worker.process.pid} is started`);
      });
      worker.on("exit", () => {
        logger.info(`Worker ${worker.process.pid} is stopped`);
      });
    }
  });

  logger.info(`Running server with ${ENV.MAX_INSTANCE} instance(s)`);
  logger.info("Starting server with mode " + ENV.NODE_ENV);

  cluster.on("exit", (worker, code, signal) => {
    logger.info(`Worker ${worker.process.pid} died. Restarting...`);

    // Remove from map
    for (const idx of Object.keys(idxToWorkerId)) {
      if (idxToWorkerId[+idx] === worker.id) {
        delete idxToWorkerId[+idx];
      }
    }

    MailServiceHandler.instance.clusterWorkerExitError(
      worker.process.pid ?? 0,
      code,
      signal
    );

    // Fork new worker
    const idx = findWorkerIdx();
    const newWorker = cluster.fork({ WORKER_INDEX: String(idx) });
    idxToWorkerId[idx] = newWorker.id;
  });

  // Socket primary
  setupPrimary();

  if (ENV.NODE_ENV === "production") {
    /**
     * Send an email
     */
    MailServiceHandler.instance.applicationStarted();
  }
} else {
  const logger = LoggerService.instance;

  const app: Express = express();
  app.use(cors(corsOptions));
  app.options("*", cors(corsOptions));
  app.use(helmet(helmetConfig));
  app.use(bodyParser.json({ limit: "50mb" }));
  app.use(bodyParser.urlencoded({ extended: false, limit: "50mb" }));
  app.use(cookieParser());

  // Database connection
  connectDB();

  // Proxy td.svg-2m.com or dashboard requests to FastAPI on port 9000
  app.use((req, res, next) => {
    const host = req.headers.host || "";
    const isDashboardData =
      req.path === "/api/data" &&
      !req.url.includes("seri=") &&
      !req.url.includes("device=");
    if (
      host.includes("td.svg-2m.com") ||
      req.path.startsWith("/static/") ||
      req.path === "/api/collections" ||
      req.path === "/api/stats" ||
      isDashboardData
    ) {
      const proxyReq = http.request(
        {
          host: "127.0.0.1",
          port: 9000,
          path: req.url,
          method: req.method,
          headers: Object.assign({}, req.headers, {
            host: req.headers.host || "td.svg-2m.com",
          }),
        },
        (proxyRes) => {
          res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
          proxyRes.pipe(res);
        }
      );
      proxyReq.on("error", () => {
        if (!res.headersSent) {
          res.status(502).send("Dashboard proxy error");
        }
      });
      return req.pipe(proxyReq);
    }
    next();
  });

  // Enable gzip compression for svg-2m responses only (after sibling proxy middleware)
  app.use(compression());

  // init endpoints
  initRouters(app);

  // Web folder (cache hashed Vite assets aggressively; keep index.html fresh)
  app.use(
    "/assets",
    express.static(resolvePath("web", "assets"), {
      maxAge: "30d",
      immutable: true,
    })
  );
  app.use(express.static(resolvePath("web"), { index: false }));
  app.get("*", (_req, res) => {
    const indexHtml = readFileSync(resolvePath("web", "index.html"), {
      encoding: "utf-8",
    });
    /**
     * Todo: Pass any data from server to client
     */
    const embedded = {
      version: packageJson.version,
      name: packageJson.name,
    };
    res.setHeader("Cache-Control", "no-cache");
    return res.send(
      ejs.render(indexHtml, {
        SERVER_EMBEDDED_DATA: JSON.stringify(embedded),
      })
    );
  });

  const isLenepHost = (host?: string) =>
    String(host || "").split(":")[0].toLowerCase() === "lenep.svg-2m.com";

  let lenepCertContext: tls.SecureContext | null = null;
  try {
    lenepCertContext = tls.createSecureContext({
      key: readFileSync(
        "C:\\Users\\Administrator\\Desktop\\cert\\lenep.svg-2m.com-key.pem"
      ),
      cert: readFileSync(
        "C:\\Users\\Administrator\\Desktop\\cert\\lenep.svg-2m.com-crt.pem"
      ),
    });
  } catch (e) {
    console.error("Could not load lenep.svg-2m.com cert", e);
  }

  let tdCertContext: tls.SecureContext | null = null;
  try {
    tdCertContext = tls.createSecureContext({
      key: readFileSync(
        "C:\\Users\\Administrator\\Desktop\\cert\\td.svg-2m.com-key.pem"
      ),
      cert: readFileSync(
        "C:\\Users\\Administrator\\Desktop\\cert\\td.svg-2m.com-crt.pem"
      ),
    });
  } catch (e) {
    console.error("Could not load td.svg-2m.com cert", e);
  }

  let defaultCertContext: tls.SecureContext | null = null;
  try {
    defaultCertContext = tls.createSecureContext({
      key: ENV.SSL_KEY_KEY,
      cert: ENV.SSL_CERT_KEY,
    });
  } catch (e) {
    console.error("Could not load default cert", e);
  }

  const httpsServer = https.createServer(
    {
      SNICallback: (domain, cb) => {
        if (isMusicStudyHost(domain)) {
          cb(null, musicStudyCertificate(domain));
          return;
        }
        if (domain === "lenep.svg-2m.com" && lenepCertContext) {
          cb(null, lenepCertContext);
        } else if (domain === "td.svg-2m.com" && tdCertContext) {
          cb(null, tdCertContext);
        } else if (defaultCertContext) {
          cb(null, defaultCertContext);
        } else {
          cb(new Error("No certificate available"), undefined);
        }
      },
      key: ENV.SSL_KEY_KEY,
      cert: ENV.SSL_CERT_KEY,
    },
    (req, res) => {
      if (isLenepHost(req.headers.host)) {
        const headers = Object.assign({}, req.headers, {
          "x-forwarded-for": req.socket?.remoteAddress || "",
          "x-forwarded-proto": "https",
        });
        const proxyReq = http.request(
          {
            host: "127.0.0.1",
            port: 8000,
            path: req.url,
            method: req.method,
            headers,
          },
          (proxyRes) => {
            res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
            proxyRes.pipe(res);
          }
        );
        proxyReq.on("error", () => {
          if (!res.headersSent) {
            res.statusCode = 502;
            res.end("LENEP proxy error");
          }
        });
        return req.pipe(proxyReq);
      }
      return app(req, res);
    }
  );

  httpsServer.on("upgrade", (req, socket, _head) => {
    const host = req.headers.host || "";
    const reqUrl = req.url || "";
    if (host.includes("td.svg-2m.com") || reqUrl.startsWith("/ws")) {
      const proxyReq = http.request({
        host: "127.0.0.1",
        port: 9000,
        path: reqUrl,
        method: req.method,
        headers: req.headers,
      });
      proxyReq.on("upgrade", (proxyRes, proxySocket, _proxyHead) => {
        let resHeaders = "";
        for (const [k, v] of Object.entries(proxyRes.headers)) {
          resHeaders += `${k}: ${v}\r\n`;
        }
        socket.write(
          "HTTP/1.1 101 Switching Protocols\r\n" + resHeaders + "\r\n"
        );
        proxySocket.pipe(socket);
        socket.pipe(proxySocket);
      });
      proxyReq.on("error", () => {
        try {
          socket.destroy();
        } catch (_e) {}
      });
      proxyReq.end();
    }
  });

  // Socket setup
  const io = new Server(httpsServer, {
    cors: {
      origin: ENV.CORS_ORIGIN,
      methods: ["GET", "POST"],
    },
  });
  io.use(requireSocketAuth());
  io.adapter(createAdapter());

  SocketService.getInstance(io).initHandler();
  routeMusicStudy(httpsServer);

  httpsServer.listen(ENV.API_PORT, () => {
    logger.info(`API server running at port ${ENV.API_PORT}`);
    logger.info(`Socket.IO server running on port ${ENV.API_PORT}`);
  });

  // For internal services
  if (process.env.WORKER_INDEX === "0") {
    // Start backup service
    BackupService.instance.start();
    // Start seri data latest service
    SeriDataLatestService.instance.setup().startInterval();
  }

  /**
   * API new series data endpoint
   */
  const dataApp = express();
  dataApp.use(musicStudyHttp);
  dataApp.use((req, res, next) => {
    if (
      isLenepHost(req.headers.host) &&
      !(req.url || "").startsWith("/.well-known/acme-challenge/")
    ) {
      res.writeHead(301, {
        Location: "https://lenep.svg-2m.com" + (req.url || "/"),
      });
      return res.end();
    }
    next();
  });
  dataApp.use(cors(corsOptions));

  // Device data endpoint (when 'seri' parameter is passed)
  dataApp.get("/api/data", (req, res, next) => {
    if (req.query.seri || req.query.device) {
      return limit()(req, res, () =>
        seriDataControllerInstance.registerData(req, res)
      );
    }
    next();
  });

  // Fallback proxy to Python FastAPI dashboard on port 9000
  dataApp.use((req, res) => {
    const proxyReq = http.request(
      {
        host: "127.0.0.1",
        port: 9000,
        path: req.url,
        method: req.method,
        headers: Object.assign({}, req.headers, {
          host: req.headers.host || "td.svg-2m.com",
        }),
      },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
        proxyRes.pipe(res);
      }
    );
    proxyReq.on("error", () => {
      if (!res.headersSent) {
        res.status(502).send("Dashboard proxy error");
      }
    });
    req.pipe(proxyReq);
  });

  const dataServer = http.createServer(dataApp);

  // Proxy WebSocket upgrades on port 80 to port 9000
  dataServer.on("upgrade", (req, socket, _head) => {
    const proxyReq = http.request({
      host: "127.0.0.1",
      port: 9000,
      path: req.url,
      method: req.method,
      headers: req.headers,
    });
    proxyReq.on("upgrade", (proxyRes, proxySocket, _proxyHead) => {
      let resHeaders = "";
      for (const [k, v] of Object.entries(proxyRes.headers)) {
        resHeaders += `${k}: ${v}\r\n`;
      }
      socket.write(
        "HTTP/1.1 101 Switching Protocols\r\n" + resHeaders + "\r\n"
      );
      proxySocket.pipe(socket);
      socket.pipe(proxySocket);
    });
    proxyReq.on("error", () => {
      try {
        socket.destroy();
      } catch (_e) {}
    });
    proxyReq.end();
  });

  dataServer.listen(80, () => {
    logger.info(`Served new data endpoint & Dashboard proxy on port 80`);
  });
}
