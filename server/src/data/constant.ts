export const REGEX = {
  USERNAME_REGEX: /^[a-zA-Z0-9]{3,20}$/,
  PASSWORD_REGEX:
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,32}$/,
  EMAIL_REGEX: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  PHONE_REGEX: /^(?:\+84|0)(?:\d{1,3})[-.\s]?\d{3}[-.\s]?\d{4,5}$/,
} as const;

export enum EHttpResponseCode {
  INTERNAL_SERVER_ERROR = 500,
  BAD_REQUEST = 400,
  RESOURCE_EXISTED = 422,
  RESOURCE_NOT_EXISTED = 404,
  AUTHORIZATION_ERROR = 403,
}

export const DB_COLLECTIONS = {
  user: "users",
  seri: "series",
  seriData: "series-data",
  accountRequest: "account-requests",
  backupReport: "backup-reports",
  seriDataLatest: "series-data-latest",
  activityLog: "activity-logs",
} as const;

export enum EUserRole {
  ADMIN = 1,
  USER = 2,
  ALL = 3,
}

export enum EDateFormat {
  YEAR_MONTH_DAY = "yyyy/MM/dd",
  DAY_MONTH_YEAR = "dd/MM/yyyy",
  HOUR_MINUTE_SECOND = "HH:mm:ss",
  FULL_DATE = "yyyy/MM/dd HH:mm:ss",
  FULL_DATE_VN = "dd/MM/yyyy HH:mm:ss"
}

export enum EBackupCategory {
  SERI = 1,
  SERI_DATA = 2,
  LOGS = 4,
}

export enum EBackupStatus {
  PENDING = 1,
  RUNNING = 2,
  SUCCESS = 4,
  CANCEL = 8,
  ERROR = 16,
}

export enum EBackupDetailType {
  /**
   * User A created backup,
   */
  CREATED = 1,

  /**
   * User A running backup
   */
  RUNNING = 2,

  /**
   * User A cancel backup
   */
  CANCEL = 3,

  /**
   * Backup error occurred
   */
  ERROR = 4,

  /**
   * Success data
   */
  SUCCESS = 5,

  /**
   * Pending data
   */
  PENDING = 6,
}

export enum EBackupDetailReason {
  OUT_OF_DATE = "OUT_OF_DATE",
  OUT_OF_SESSION = "OUT_OF_SESSION",
  USER_CANCEL = "USER_CANCEL",
}

export enum ECookieKey {
  REFRESH_TOKEN = "refresh-token",
  USER_ID = "user-id",
}
