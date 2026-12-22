require("dotenv").config();
import { readFileContent } from "../utils/file";
import os from "os";
import { resolvePath } from "../utils";

const defaultPath = (subFolder: string, fileName: string) => {
  return resolvePath(subFolder, fileName);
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
  API_PORT: +(process.env.API_PORT || 443) as number,
  SVG_DATA_API_PORT: +(process.env.SVG_DATA_API_PORT || 8080) as number,
  CORS_ORIGIN: (process.env.CORS_ORIGIN || "*").split(",") as string[],
  MAX_INSTANCE: Math.min(
    +(process.env.MAX_INSTANCE || Number.MAX_SAFE_INTEGER),
    os.cpus().length
  ) as number,
  LOG_FOLDER_PATH: process.env.LOG_FOLDER_PATH || resolvePath("logs"),
  SUB_LOG_FOLDER: process.env.SUB_LOG_FOLDER || "default",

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

  BCRYPT_SALT_ROUNDS: +(process.env.BCRYPT_SALT_ROUNDS || 10) as number,
  NODE_ENV:
    process.env.NODE_ENV === "development" ? "development" : "production",

  // Mailer
  NODE_MAILER_SERVICE: process.env.NODE_MAILER_SERVICE || "",
  NODE_MAILER_CONFIG_HOST: process.env.NODE_MAILER_CONFIG_HOST || "",
  NODE_MAILER_CONFIG_PORT: +(process.env.NODE_MAILER_CONFIG_PORT || 3000),
  NODE_MAILER_ALIAS: process.env.NODE_MAILER_ALIAS || "",
  NODE_MAILER_PASSWORD: process.env.NODE_MAILER_PASSWORD || "",
  NODE_MAILER_SENDER: process.env.NODE_MAILER_SENDER || "",
  ADMIN_MAILS: (process.env.ADMIN_MAILS || "").split(","),

  // Backup
  SESSION_ID: String(Date.now()),
  BACKUP_FOLDER_PATH: !process.env.BACKUP_FOLDER_PATH
    ? resolvePath("SVG2M-Backup")
    : process.env.BACKUP_FOLDER_PATH!,

  // TASKS
  LATEST_DATE_UPDATE_INTERVAL: +(
    process.env.LATEST_DATE_UPDATE_INTERVAL || 2000
  ),
} as const;
