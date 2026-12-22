export enum EWorkerEventAction {
  LOGGING = "logging",
  SOCKET = "socket",
  DATA_SYNCH = "data-synch",
  SERI_DATA_LATEST = "seri-data-latest",
}

export interface IWorkerEventOptions {
  // Emit to all others workers except the worker emit event
  recursive?: boolean;
}

export interface IWorkerEvent<T> {
  action: EWorkerEventAction;
  pid: number;
  payload: T;
  options?: IWorkerEventOptions;
}

export const toWorkerEvent = <T>(
  action: EWorkerEventAction,
  payload: T,
  pid: number,
  options: IWorkerEventOptions
): IWorkerEvent<T> => {
  return {
    action,
    payload,
    pid,
    options
  };
};

export interface IWorkerEventLogging {
  level: "info" | "warn" | "error" | "debug";
  message: string;
  meta: any[];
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
  SOCKET_ONE: (userId: string, socketId: string) =>
    `SOCKET_ONE@${userId}@${socketId}`,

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
   * When a backup is pending
   */
  A_BACKUP_PENDING = "A_BACKUP_PENDING",

  /**
   * When a backup is removed
   */
  A_BACKUP_REMOVED = "A_BACKUP_REMOVED",

  /**
   * When a backup is running
   */
  A_BACKUP_RUNNING = "A_BACKUP_RUNNING",

  /**
   * When a backup is canceled
   */
  A_BACKUP_CANCELED = "A_BACKUP_CANCELED",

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
