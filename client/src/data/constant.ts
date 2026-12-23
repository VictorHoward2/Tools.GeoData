export enum ELocalStorageKey {
  ACCESS_TOKEN = "access-token",
  REFRESH_TOKEN = "refresh-token",
  ACCOUNT = "account",
}

export enum EApiEndpoint {
  LOGIN = "/api/login",
  LOGOUT = "/api/logout",
  REFRESH_TOKEN = "/api/refresh-token",

  USERS = "/api/users",
  USERS_USER = "/api/users/:userId",
  USERS_USER_SERIES = "/api/users/:userId/series",
  USERS_USER_PASSWORD = "/api/users/:userId/password",

  REQUESTS = "/api/requests",
  REQUESTS_REQUEST = "/api/requests/:requestId",

  NEW_DATA = "/api/new-data",
  DATA_DELETE_REAUTH = "/api/data/delete-reauth",
  SERIES_SERI_DATA = "/api/series/:seri/data",
  SERIES_SERI_DATA_COUNT = "/api/series/:seri/data/count",
  SERIES_DATA_LATEST = "api/series/data/latest",
  SERIES_DATA = "api/series/data",

  SERIES = "/api/series",
  SERIES_SERI = "/api/series/:seri",

  BACKUPS = "/api/backups",
  BACKUPS_BACKUP = "/api/backups/:backupId",
  BACKUPS_BACKUP_RUN = "/api/backups/:backupId/run",
  BACKUPS_BACKUP_CANCEL = "/api/backups/:backupId/cancel",
  BACKUPS_BACKUP_PENDING = "api/backups/:backupId/pending",
  BACKUPS_BACKUP_DETAILS = "/api/backups/:backupId/details",
  BACKUPS_BACKUP_FILES_UUID = "api/backups/:backupId/files/:uuid",

  ACTIVITY_LOGS = "/api/activity-logs",
}

export enum EUserRole {
  ADMIN = 1,
  USER = 2,
  ALL = 3,
}

export enum EUserAccountRequestStatus {
  PENDING = 0,
  APPROVED = 1,
  REJECTED = 2,
}

export enum EDateFormat {
  YEAR_MONTH_DAY = "yyyy/MM/dd",
  YEAR_MONTH_DAY_MINUS = "yyyy-MM-dd",
  HOUR_MINUTE_SECOND = "HH:mm:ss",
  FULL_DATE = "yyyy/MM/dd HH:mm:ss",
  FULL_DATE_REVERSE = "HH:mm:ss dd/MM/yyyy",
}

export const SOCKET_CHANNEL = {
  SERI_DATA_ALL: "@seri-data.all",
  SERI_DATA_ONE: (seriId: string) => `@seri-data.${seriId}`,

  MANAGE_USER_ALL: "@manage.user.all",
  MANAGE_ACCOUNT_REQUEST_ALL: "@manage.account.request.all",
  MANAGE_SERI_ALL: "@manage.seri.all",

  ADMIN_ALL: "@admin.all",
  USER_ALL: "@user.all",
  ALL: "@all",

  USER_ONE: (userId: string) => `@user.${userId}`,
  IP_ONE: (ipv4: string) => `@ip.${ipv4}`,

  MANAGE_BACKUP_ALL: "manage.backup.all",
  MANAGE_BACKUP_ONE_DETAILS: (backupId: string) =>
    `manage.backup.${backupId}.details`,
} as const;

export enum ESocketEventServer {
  /**
   * When a new data is registered for a seri
   */
  NEW_SERI_DATA = "NEW_SERI_DATA",

  /**
   * When a new socket is connected
   */
  AN_USER_ONLINE = "AN_USER_ONLINE",

  /**
   * When a socket is disconnected
   */
  AN_USER_OFFLINE = "AN_USER_OFFLINE",

  /**
   * When a new user is created (created or approved by admin)
   */
  AN_USER_CREATED = "AN_USER_CREATED",

  /**
   * When an user is removed
   */
  AN_USER_REMOVED = "AN_USER_REMOVED",

  /**
   * When an user data is updated
   */
  AN_USER_CHANGED = "AN_USER_CHANGED",

  /**
   * When an user data is updated it self
   */
  SELF_USER_CHANGED = "SELF_USER_CHANGED",

  /**
   * When an account request is created
   */
  AN_ACCOUNT_REQUEST_CREATED = "AN_ACCOUNT_REQUEST_CREATED",

  /**
   * When an account request is approved
   */
  AN_ACCOUNT_REQUEST_APPROVED = "AN_ACCOUNT_REQUEST_APPROVED",

  /**
   * When an account request is removed
   */
  AN_ACCOUNT_REQUEST_REMOVED = "AN_ACCOUNT_REQUEST_REMOVED",

  /**
   * When a seri is created
   */
  A_SERI_CREATED = "A_SERI_CREATED",

  /**
   * When a seri is removed
   */
  A_SERI_REMOVED = "A_SERI_REMOVED",

  /**
   * When a seri is updated
   */
  A_SERI_UPDATED = "A_SERI_UPDATED",

  /**
   * When a backup is created
   */
  A_BACKUP_CREATED = "A_BACKUP_CREATED",

  /**
   * When a backup is running
   */
  A_BACKUP_RUNNING = "A_BACKUP_RUNNING",

  /**
   * When a backup is canceled
   */
  A_BACKUP_CANCELED = "A_BACKUP_CANCELED",

  /**
   * When a backup is pending
   */
  A_BACKUP_PENDING = "A_BACKUP_PENDING",

  /**
   * When a backup is removed
   */
  A_BACKUP_REMOVED = "A_BACKUP_REMOVED",

  /**
   * When a backup is canceled
   */
  A_BACKUP_ERROR = "A_BACKUP_ERROR",

  /**
   * When a backup is canceled
   */
  A_BACKUP_SUCCESS = "A_BACKUP_SUCCESS",

  /**
   * When a backup has new detail
   */
  A_BACKUP_DETAIL = "A_BACKUP_DETAIL",

  /**
   * Return the current users connections status
   */
  RES_USERS_CONNECTED_STATUS = "RES_USERS_CONNECTED_STATUS",

  FORCE_LOGOUT = "FORCE_LOGOUT",
}

export enum ESocketEventClient {
  JOIN_CHANNEL = "channel.join",
  LEAVE_CHANNEL = "channel.leave",

  GET_USERS_CONNECTED_STATUS = "get.users-connected.status",

  REQ_LOGOUT_USER = "request.logout.user",
}

export enum EIntervalType {
  REALTIME = 100,
  ONE_SECOND = 1000,
  TWO_SECONDS = 2000,
  THREE_SECONDS = 3000,
  FOUR_SECONDS = 4000,
  FIVE_SECONDS = 5000,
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
