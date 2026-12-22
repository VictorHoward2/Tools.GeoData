import cluster from "cluster";
import winston from "winston";
import { format } from "winston";
import DailyRotateFile from "winston-daily-rotate-file";
import { EWorkerEventAction, IWorkerEvent, IWorkerEventLogging } from "../data";
import { ENV } from "../config";

const logFormat = format.combine(
  format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  format.printf((info) => {
    const pid = (info?.meta as any)?.pid;
    const strNum = (pid ?? "Main").toString().slice(0, 5) as string;
    const padded = strNum.padEnd(5, " ");
    return `[${padded}] [${info.timestamp}] [${info.level.toUpperCase()}]: ${
      info.message
    }`;
  })
);

export class LoggerService {
  private _fileTransport: DailyRotateFile | null;
  private _consoleTransport: winston.transports.ConsoleTransportInstance | null;
  private _logger: winston.Logger | null;

  private get isPrimary() {
    return cluster.isPrimary;
  }

  private get pid() {
    return process.pid;
  }

  private get fileTransport() {
    return (this._fileTransport ??= new DailyRotateFile({
      filename: "logs/" + ENV.SUB_LOG_FOLDER + "/%DATE%.log",
      datePattern: "YYYY-MM-DD",
      zippedArchive: true,
      maxSize: "20m",
      maxFiles: "30d",
    }));
  }

  private get consoleTransport() {
    return (this._consoleTransport ??= new winston.transports.Console({
      format: logFormat,
    }));
  }

  private get logger() {
    return (this._logger ??= winston.createLogger({
      level: "info",
      format: logFormat,
      transports: [this.consoleTransport, this.fileTransport],
    }));
  }

  private constructor() {
    this._fileTransport = null;
    this._consoleTransport = null;
    this._logger = null;

    if (this.isPrimary) {
      this.initHandler();
    }
  }

  public info(message: string, ...meta: any[]) {
    if (this.isPrimary) {
      this.log("info", message, meta);
    } else {
      this.send("info", message, meta);
    }
  }

  public warn(message: string, ...meta: any[]) {
    if (this.isPrimary) {
      this.log("warn", message, meta);
    } else {
      this.send("warn", message, meta);
    }
  }

  public error(message: string, ...meta: any[]) {
    if (this.isPrimary) {
      this.log("error", message, meta);
    } else {
      this.send("error", message, meta);
    }
  }

  public debug(message: string, ...meta: any[]) {
    if (this.isPrimary) {
      this.log("debug", message, meta);
    } else {
      this.send("debug", message, meta);
    }
  }

  private send(
    level: "info" | "error" | "warn" | "debug",
    message: string,
    meta: any[]
  ) {
    if (process.send == null) return;
    const event: IWorkerEvent<IWorkerEventLogging> = {
      action: EWorkerEventAction.LOGGING,
      pid: this.pid,
      payload: {
        level: level,
        message: message,
        meta: meta,
      },
    };
    process.send(event);
  }

  private log(
    level: "info" | "error" | "warn" | "debug",
    message: string,
    ...meta: any[]
  ) {
    switch (level) {
      case "info":
        this.logger.info(message, ...meta);
        break;
      case "error":
        this.logger.error(message, ...meta);
        break;
      case "warn":
        this.logger.warn(message, ...meta);
        break;
      case "debug":
        this.logger.debug(message, ...meta);
        break;
    }
  }

  private initHandler() {
    const workerDict = cluster.workers ?? {};
    for (const workerId in workerDict) {
      const worker = workerDict[workerId];
      if (worker != null) {
        worker.on("message", (data) => {
          if (typeof data !== "object" && data.action == null) return;

          const event = data as IWorkerEvent<unknown>;
          if (event.action !== EWorkerEventAction.LOGGING) return;

          // Event for log
          const logEvent = event as IWorkerEvent<IWorkerEventLogging>;
          const { level, message, meta } = logEvent.payload;
          this.log(level, message, {
            meta: {
              pid: logEvent.pid,
            },
            ...meta,
          });
        });
      }
    }
  }

  private static _instance: LoggerService | null = null;
  static get instance() {
    return (LoggerService._instance ??= new LoggerService());
  }
}
