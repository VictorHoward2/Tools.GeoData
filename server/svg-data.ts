process.env.SUB_LOG_FOLDER = "svg-data-server";

import express, { Express } from "express";
import { connectDB } from "./src/db";
import cors from "cors";
import bodyParser from "body-parser";
import { ENV } from "./src/config";
import { LoggerService, MailServiceHandler } from "./src/services";
import https from "https";
import { ROUTES } from "./src/route/route";
import { errorHandler, limit } from "./src/middlewares";
import { seriDataControllerInstance } from "./src/controllers";
import { serializeError } from "./src/utils";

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

const logger = LoggerService.instance;

const app: Express = express();
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(bodyParser.json({}));
app.use(bodyParser.urlencoded({ extended: false }));

const router = express.Router();
// Register new data
router.get(ROUTES.NEW_DATA, limit(), seriDataControllerInstance.registerData);
router.use(errorHandler);
app.use("/api", router);

// Database connection
connectDB();

const httpsServer = https.createServer(
  {
    key: ENV.SSL_KEY_KEY,
    cert: ENV.SSL_CERT_KEY,
  },
  app
);

httpsServer.listen(ENV.SVG_DATA_API_PORT, () => {
  logger.info(`API server running at port ${ENV.SVG_DATA_API_PORT}`);
});

process.on("uncaughtException", (err, origin) => {
  logger.error("Process uncaughtException " + origin + serializeError(err));
  MailServiceHandler.instance.clusterWorkerExitError(
    process.pid ?? 0,
    origin,
    serializeError(err)
  );
  throw err;
});
