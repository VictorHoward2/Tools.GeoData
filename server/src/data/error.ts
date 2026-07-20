import { EHttpResponseCode } from "./constant";

export enum EInternalErrorCode {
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

export interface IInternalErrorDataLike {
  code?: EHttpResponseCode;
  message?: string;
  errCode: EInternalErrorCode;
  data?: {
    target: string;
    reason: string;
  };
}

export class InternalError<T extends IInternalErrorDataLike> extends Error {
  protected _code: number;
  protected _errCode: EInternalErrorCode;
  protected _data?: any;

  constructor(info?: T) {
    super(info?.message);
    this._code = info?.code ?? EHttpResponseCode.INTERNAL_SERVER_ERROR;
    this._errCode = info?.errCode ?? EInternalErrorCode.UNKNOWN;
    this._data = info?.data;

    Object.setPrototypeOf(this, InternalError.prototype);
  }

  get code(): number {
    return this._code;
  }

  get errCode(): EInternalErrorCode {
    return this._errCode;
  }

  set code(value: number) {
    this._code = value;
  }

  get data(): any {
    return this._data;
  }
}

export class InvalidDataError extends InternalError<IInternalErrorDataLike> {
  constructor(info?: IInternalErrorDataLike) {
    super(info);
    this.code = info?.code ?? EHttpResponseCode.BAD_REQUEST;

    Object.setPrototypeOf(this, InvalidDataError.prototype);
  }
}

export class ResourceNotFoundError extends InternalError<IInternalErrorDataLike> {
  constructor(info?: IInternalErrorDataLike) {
    super(info);
    this.code = info?.code ?? EHttpResponseCode.RESOURCE_NOT_EXISTED;

    Object.setPrototypeOf(this, ResourceNotFoundError.prototype);
  }
}

export class AuthorizationError extends InternalError<IInternalErrorDataLike> {
  constructor(info?: IInternalErrorDataLike) {
    super(info);
    this.code = info?.code ?? EHttpResponseCode.AUTHORIZATION_ERROR;

    Object.setPrototypeOf(this, AuthorizationError.prototype);
  }
}
