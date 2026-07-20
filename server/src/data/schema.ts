import {
  EBackupCategory,
  EBackupDetailReason,
  EBackupDetailType,
  EUserRole,
} from "./constant";

export interface IDated {
  createdAt: Date;
  createdBy: string | null;
  updatedAt: Date;
  updatedBy: string | null;
}

export interface IActivated {
  active: boolean;
}

export interface IUser {
  username: string;
  password: string;
  role: EUserRole;

  email: string | null;
  phone: string | null;
  fullname: string | null;
  avatar: string | null;

  unit: string | null;
  series: string[];
}

export interface ISeri {
  value: string;
  unit: string | null;
  phone: string | null;
}

export interface ISeriData {
  seri: string;
  time: Date;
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

export enum EUserAccountRequestStatus {
  PENDING = 0,
  APPROVED = 1,
  REJECTED = 2,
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
