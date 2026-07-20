import express, { Express } from "express";
import { connectDB } from "./src/db";
import { initRouters } from "./src/route";
import cors from "cors";
import bodyParser from "body-parser";
import { ENV, packageJson } from "./src/config";
import cluster from "cluster";
import {
  BackupService,
  LoggerService,
  MailServiceHandler,
  SocketService,
} from "./src/services";
import { Server } from "socket.io";
import { requireSocketAuth } from "./src/middlewares";
import https from "https";
import { runDbInit } from "./src/db/populate";
import path from "path";
import ejs from "ejs";
import { readFileSync } from "fs";
import cookieParser from "cookie-parser";
import { setupPrimary, createAdapter } from "@socket.io/cluster-adapter";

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
  for (let i = 0; i < ENV.MAX_INSTANCE; i++) {
    cluster.fork({ WORKER_INDEX: String(i) });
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

  cluster.on("exit", (worker, _code, _signal) => {
    logger.info(`Worker ${worker.process.pid} died. Restarting...`);
    cluster.fork();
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
  app.use(bodyParser.json({ limit: "50mb" }));
  app.use(bodyParser.urlencoded({ extended: false, limit: "50mb" }));
  app.use(cookieParser());

  // Database connection
  connectDB();

  // init endpoints
  initRouters(app);

  // Web folder
  app.use(express.static(path.join(process.cwd(), "web"), { index: false }));
  app.get("*", (_req, res) => {
    const indexHtml = readFileSync(
      path.join(process.cwd(), "web", "index.html"),
      { encoding: "utf-8" }
    );
    /**
     * Todo: Pass any data from server to client
     */
    const embedded = {
      version: packageJson.version,
      name: packageJson.name,
    };
    return res.send(
      ejs.render(indexHtml, {
        SERVER_EMBEDDED_DATA: JSON.stringify(embedded),
      })
    );
  });

  const httpsServer = https.createServer(
    {
      key: ENV.SSL_KEY_KEY,
      cert: ENV.SSL_CERT_KEY,
    },
    app
  );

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

  httpsServer.listen(ENV.API_PORT, () => {
    logger.info(`API server running at port ${ENV.API_PORT}`);
    logger.info(`Socket.IO server running on port ${ENV.API_PORT}`);
  });

  // For backup
  if (process.env.WORKER_INDEX === "0") {
    BackupService.instance.start();
  }
}
