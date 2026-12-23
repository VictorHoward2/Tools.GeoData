export const ROUTES = {
  LOGIN: "/login",
  LOGOUT: "/logout",
  REFRESH_TOKEN: "/refresh-token",

  USERS: "/users",
  USERS_USER: "/users/:userId",
  USERS_USER_SERIES: "/users/:userId/series",
  USERS_USER_PASSWORD: "/users/:userId/password",

  REQUESTS: "/requests",
  REQUESTS_REQUEST: "/requests/:requestId",

  NEW_DATA: "/data",
  DATA_DELETE_REAUTH: "/data/delete-reauth",
  SERIES_SERI_DATA: "/series/:seri/data",
  SERIES_SERI_DATA_COUNT: "/series/:seri/data/count",
  SERIES_DATA_LATEST: "/series/data/latest",
  SERIES_DATA: "/series/data",

  SERIES: "/series",
  SERIES_SERI: "/series/:seri",

  BACKUPS: "/backups",
  BACKUPS_BACKUP: "/backups/:backupId",
  BACKUPS_BACKUP_RUN: "/backups/:backupId/run",
  BACKUPS_BACKUP_CANCEL: "/backups/:backupId/cancel",
  BACKUPS_BACKUP_PENDING: "/backups/:backupId/pending",
  BACKUPS_BACKUP_DETAILS: "/backups/:backupId/details",
  BACKUPS_BACKUP_FILES_UUID: "/backups/:backupId/files/:uuid",

  ACTIVITY_LOGS: "/activity-logs",
} as const;
