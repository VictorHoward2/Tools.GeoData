import path from "path";
import { readFileContent } from "../utils/file";
require("dotenv").config();
import os from "os";

const defaultPath = (subFolder: string, fileName: string) => {
  return path.join(process.cwd(), subFolder, fileName);
};

const JWT_PRIVATE_PATH = (process.env.JWT_PRIVATE_PATH ||
  defaultPath("security", "jwt.pem")) as string;
const JWT_ACCESS_TOKEN_EXPIRED_IN = (process.env.JWT_ACCESS_TOKEN_EXPIRED_IN ||
  "1h") as string;
const JWT_REFRESH_TOKEN_EXPIRED_IN = (process.env
  .JWT_REFRESH_TOKEN_EXPIRED_IN || "7d") as string;
const SSL_CERT_PATH = (process.env.SSL_CERT_PATH ||
  defaultPath("security", "cert.pem")) as string;
const SSL_KEY_PATH = (process.env.SSL_KEY_PATH ||
  defaultPath("security", "key.pem")) as string;

export const ENV = {
  // Server config
  API_PORT: +(process.env.API_PORT || 3000) as number,
  SOCKET_PORT: +(process.env.SOCKET_PORT || 3001) as number,
  CORS_ORIGIN: (process.env.CORS_ORIGIN || "*").split(",") as string[],
  MAX_INSTANCE: Math.min(
    +(process.env.MAX_INSTANCE || Number.MAX_SAFE_INTEGER),
    os.cpus().length
  ) as number,
  LOG_FOLDER_PATH:
    process.env.LOG_FOLDER_PATH || path.join(process.cwd(), "logs"),
  CALL_INIT_DB: process.env.CALL_INIT_DB === "true",

  // Database config
  MONGODB_LOCAL_URI: (process.env.MONGODB_LOCAL_URI || "") as string,

  // Security
  JWT_PRIVATE_PATH,
  JWT_PRIVATE_KEY: readFileContent(JWT_PRIVATE_PATH),
  JWT_ACCESS_TOKEN_EXPIRED_IN,
  JWT_REFRESH_TOKEN_EXPIRED_IN,

  SSL_CERT_PATH,
  SSL_CERT_KEY: readFileContent(SSL_CERT_PATH),
  SSL_KEY_PATH,
  SSL_KEY_KEY: readFileContent(SSL_KEY_PATH),

  BCRYPT_SALT_ROUNDS: +(process.env.PORT || 10) as number,
  NODE_ENV:
    process.env.NODE_ENV === "development" ? "development" : "production",

  // Mailer
  NODE_MAILER_SERVICE: process.env.NODE_MAILER_SERVICE ?? "",
  NODE_MAILER_CONFIG_HOST: process.env.NODE_MAILER_CONFIG_HOST ?? "",
  NODE_MAILER_CONFIG_PORT: +(process.env.NODE_MAILER_CONFIG_PORT ?? 3000),
  NODE_MAILER_ALIAS: process.env.NODE_MAILER_ALIAS ?? "",
  NODE_MAILER_PASSWORD: process.env.NODE_MAILER_PASSWORD ?? "",
  NODE_MAILER_SENDER: process.env.NODE_MAILER_SENDER ?? "",
  ADMIN_MAILS: (process.env.ADMIN_MAILS ?? "").split(","),

  // Backup
  SESSION_ID: String(Date.now()),
  BACKUP_FOLDER_PATH: !process.env.BACKUP_FOLDER_PATH
    ? path.join(process.cwd(), "SVG2M-Backup")
    : path.join(process.cwd(), process.env.BACKUP_FOLDER_PATH!),
} as const;
