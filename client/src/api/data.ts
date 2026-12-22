import { EUserAccountRequestStatus, EUserRole } from "../data";
import {
  EBackupCategory,
  EBackupDetailReason,
  EBackupDetailType,
  EBackupStatus,
} from "../data/constant";

export interface IUserExposedSimple {
  avatar: string | null;
  unit: string | null;
  username: string;
  email: string | null;
  phone: string | null;
  fullname: string | null;
  role: EUserRole;
  active: boolean;
  _id: string;
  createdAt: number;
  updatedAt: number;
  allowAllSeries: boolean;
}

export interface IUserExposedShort {
  avatar: string | null;
  unit: string | null;
  fullname: string | null;
  _id: string;
}

export interface IUserExposedDetail extends IUserExposedSimple {
  createdBy: IUserExposedShort | null;
  updatedBy: IUserExposedShort | null;
}

export interface IAccountRequestExposedSimple {
  username: string;
  phone: string | null;
  role: EUserRole;
  email: string | null;
  fullname: string | null;
  avatar: string | null;
  unit: string | null;
  _id: string;
  createdAt: number;
  updatedAt: number;
  approvedAt: number | null;
  status: EUserAccountRequestStatus;
}

export interface IAccountRequestExposedDetail
  extends IAccountRequestExposedSimple {
  updatedBy: IUserExposedShort | null;
  approvedBy: IUserExposedShort | null;
}

export interface ILoginData {
  username: string;
  password: string;
}

export interface IUserUpdatable {
  email?: string | null;
  avatar?: string | null;
  unit?: string | null;
  phone?: string | null;
  fullname?: string | null;
  role?: EUserRole | null;
  active?: boolean | null;
  allowAllSeries?: boolean | null;
  series?: string[] | null;
}

export interface IUserChangePassword {
  password: string;
}

export interface IAccountRequest {
  // Account data
  username: string;
  password: string;
  role: EUserRole;
  email: string | null;
  phone: string | null;
  fullname: string | null;
  avatar: string | null;
  unit: string | null;
}

export interface IAccountRequestQuery {
  skip?: number;
  limit?: number;
}

export interface ISeriExposedSimple {
  value: string;
  unit: string | null;
  phone: string | null;
  _id: string;
  createdAt: number;
  updatedAt: number;
}

export interface ISeriExposedDetail extends ISeriExposedSimple {
  createdBy: IUserExposedShort | null;
  updatedBy: IUserExposedShort | null;
}

export interface ISeri {
  value: string;
  unit: string | null;
  phone: string | null;
}

export interface ISeriData {
  seri: string;
  time: number;
  longitude: number | null;
  latitude: number | null;
  mode: number | null;
  draDoseRate: number | null;
  draDose: number | null;
  neutron: number | null;
  actAlpha: number | null;
  actBeta: number | null;
  actGamma: number | null;
}

export interface ISeriDataExposed extends Omit<ISeriData, "time"> {
  _id: string;
  time: number;
}

export const decodeSeriDataArray = (
  keys: (keyof ISeriDataExposed)[],
  data: unknown[]
): ISeriDataExposed[] => {
  const result: ISeriDataExposed[] = [];
  for (let i = 0; i < data.length; ) {
    const convertData: any = {};
    for (let j = 0; j < keys.length; ++j) {
      const val = data[i + j];
      convertData[keys[j]] = val === "" ? null : val;
    }
    result.push(convertData);
    i += keys.length;
  }
  return result;
};

export interface ISeriDataQuery {
  seri: string;
  from?: number;
  to?: number;
  skip?: number;
  limit?: number;
}

export interface IUserSearchQuery {
  skip?: number;
  limit?: number;
  fullname?: string;
  unit?: string;
  phone?: string;
  email?: string;
}

export interface IToken {
  accessToken: string;
  refreshToken: string;
}

export interface ITokenUser extends IToken {
  user: IUserExposedDetail;
}

export interface ICoordinates {
  lat: number;
  lng: number;
}

export interface ITokenPayload {
  _id: string;
  role: EUserRole;
  validAt: number;
}

export interface ISocketUserData {
  userId: string;
  socketIds: string[];
}

export interface IBackupDetailDataCancel {
  reason: EBackupDetailReason;
  userId?: string;
  userExposedName?: string;
}

export interface IBackupDetailDataCreated {
  userId?: string;
  userExposedName?: string;
}

export interface IBackupDetailDataPending {
  userId?: string;
  userExposedName?: string;
}

export interface IBackupDetailDataTrigger {
  userId?: string;
  userExposedName?: string;
}

export interface IBackupDetailDataSuccess {
  date: string;
  count: number;
  uuid: string; // uuid of backup file
  backupId: string; // id of backup
}

export interface IBackupDetailDataError {
  error: string;
}

export interface IBackupDetail<Data = unknown> {
  type: EBackupDetailType;
  data: Data;
  date: number;
}

export interface IBackupReport {
  category: EBackupCategory;
  date: string; // YYYY-MM-DD
  runDate: Date;
}

export interface IBackupReportNew {
  category: number; // merge category
  date: string; // YYYY-MM-DD
  runDate: string; // YYYY-MM-DD HH:mm:ss
  isRunNow?: boolean;
}

export interface IBackupExposedSimple {
  _id: string;
  runDate: number;

  date: string;
  category: EBackupCategory;
  status: EBackupStatus;
  groupId: string;

  createdAt: number;
  updatedAt: number;
}

export interface IBackupExposedDetail {
  _id: string;

  date: string;
  runDate: number;
  category: EBackupCategory;
  status: EBackupStatus;
  groupId: string;

  createdAt: number;
  updatedAt: number;
  createdBy: IUserExposedShort | null;
  updatedBy: IUserExposedShort | null;
}

export enum EErrorCode {
  UNKNOWN = "UNKNOWN",
  INTERNAL_ERROR = "INTERNAL_ERROR",

  // For login
  LOGIN_USERNAME_NOT_FOUND = "LOGIN_USERNAME_NOT_FOUND",
  LOGIN_PASSWORD_INCORRECT = "LOGIN_PASSWORD_INCORRECT",
  ACCOUNT_INACTIVE = "ACCOUNT_INACTIVE",

  // For register
  REGISTER_USERNAME_EXISTED = "REGISTER_USERNAME_EXISTED",
  REGISTER_PHONE_EXISTED = "REGISTER_PHONE_EXISTED",
  REGISTER_EMAIL_EXISTED = "REGISTER_EMAIL_EXISTED",

  //   For normal user update info
  NO_USER_ID_FOUND = "NO_USER_ID_FOUND",

  // For account request approve
  NO_ACCOUNT_REQUEST_ID_FOUND = "NO_ACCOUNT_REQUEST_ID_FOUND",
  ACCOUNT_REQUEST_ALREADY_APPROVED = "ACCOUNT_REQUEST_ALREADY_APPROVED",

  NO_SERI_VALUE_FOUND = "NO_SERI_VALUE_FOUND",

  INVALID_FORMAT = "INVALID_FORMAT",
  FIELD_NOT_FOUND = "FIELD_NOT_FOUND",
  TOKEN_INVALID = "TOKEN_INVALID",
  TOKEN_EXPIRED = "TOKEN_EXPIRED",
  TOKEN_MISSING = "TOKEN_MISSING",

  NO_PERMISSION = "NO_PERMISSION",
  NOT_FOUND = "NOT_FOUND",
  RESOURCE_EXISTED = "RESOURCE_EXISTED",

  AXIOS_ERROR = "AXIOS_ERROR",

  BACKUP_IS_RUNNING = "BACKUP_IS_RUNNING",
  BACKUP_ALREADY_RUNNING = "BACKUP_ALREADY_RUNNING",
  BACKUP_IS_SUCCESS = "BACKUP_IS_SUCCESS",
  BACKUP_ALREADY_SUCCESS = "BACKUP_ALREADY_SUCCESS",
  BACKUP_IS_ERROR = "BACKUP_IS_ERROR",
  BACKUP_ALREADY_ERROR = "BACKUP_ALREADY_ERROR",
  BACKUP_IS_CANCEL = "BACKUP_IS_CANCEL",
  BACKUP_IS_NOT_CANCEL = "BACKUP_IS_NOT_CANCEL",
  BACKUP_ALREADY_CANCEL = "BACKUP_ALREADY_CANCEL",
  BACKUP_IS_PENDING = "BACKUP_IS_PENDING",
  BACKUP_ALREADY_PENDING = "BACKUP_ALREADY_PENDING",
}

export interface IRestoreSeriDataOptions {
  /**
   * Delete all data in time range of data before insert them
   */
  delete?: boolean;
  /**
   * Merge data when time is existed
   */
  merge?: boolean;

  /**
   * Create seri if not found
   */
  initSeri?: boolean;
}

export interface IRestoreSeriOptions {
  /**
   * Merge data when time is existed
   */
  merge?: boolean;
}

export interface IImportSeriBody {
  data: ISeri[];
  options: IRestoreSeriOptions;
}

export interface IImportDataBody {
  data: (Omit<ISeriData, "time"> & { time: string })[];
  options: IRestoreSeriDataOptions;
}

export interface IRestoreAnalyze {
  insert: number;
  update: number;
  delete: number;
  reject: number;
}
