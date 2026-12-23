import { NextFunction, Request, Response } from "express";
import {
  activityLogServiceInstance,
  IAccountRequestQuery,
  IUserSearchQuery,
  IUserUpdatable,
  MailServiceHandler,
  SocketWorkerService,
  userServiceInstance,
} from "../services";
import { Controller } from "./controller";
import {
  assertArrayObjectId,
  assertEmail,
  assertNumber,
  assertPassword,
  assertPhone,
  assertRole,
  assertString,
  assertUsername,
  AuthorizationError,
  ECookieKey,
  EInternalErrorCode,
  ESocketEventServer,
  EUserAccountRequestStatus,
  EUserRole,
  IAccountRequest,
  ResourceNotFoundError,
  toNotFoundError,
} from "../data";
import { IAccountRequestDocument, IUserDocument } from "../db/model";
import { SeriController } from "./seri";
import mongoose from "mongoose";

export interface IUserExposedShort
  extends Pick<IUserDocument, "avatar" | "unit" | "fullname"> {
  _id: string;
}

export interface IUserExposedSimple
  extends Pick<
    IUserDocument,
    | "avatar"
    | "unit"
    | "username"
    | "email"
    | "phone"
    | "fullname"
    | "role"
    | "active"
  > {
  _id: string;
  createdAt: number;
  updatedAt: number;
  allowAllSeries: boolean;
}

export interface IUserExposedDetail
  extends Pick<
    IUserDocument,
    | "avatar"
    | "unit"
    | "username"
    | "email"
    | "phone"
    | "fullname"
    | "role"
    | "active"
  > {
  _id: string;
  createdAt: number;
  updatedAt: number;
  createdBy: IUserExposedShort | null;
  updatedBy: IUserExposedShort | null;

  allowAllSeries: boolean;
}

export interface IAccountRequestExposedSimple
  extends Pick<
    IAccountRequest,
    "username" | "phone" | "email" | "fullname" | "avatar" | "unit" | "role"
  > {
  _id: string;
  createdAt: number;
  updatedAt: number;
  approvedAt: number | null;
}

export interface IAccountRequestExposedDetail
  extends Pick<
    IAccountRequest,
    "username" | "phone" | "email" | "fullname" | "avatar" | "unit" | "role"
  > {
  _id: string;
  createdAt: number;
  updatedAt: number;
  approvedAt: number | null;
  status: EUserAccountRequestStatus;

  updatedBy: IUserExposedShort | null;
  approvedBy: IUserExposedShort | null;
}

interface ILoginData {
  username: string;
  password: string;
}

type ILoginRequestBody = {
  [key in keyof ILoginData]: any;
};

type IChangeUserInfoRequest = {
  [key in keyof IUserUpdatable]?: unknown | null;
};

type IRegisterUserInfoRequest = {
  [key in keyof IAccountRequest]?: unknown | null;
};

type IGetAccountRequestListQuery = {
  [key in keyof IAccountRequestQuery]?: string;
};

type ISearchUsersRequestQuery = {
  [key in keyof IUserSearchQuery]?: string;
};

export class UserController extends Controller {
  public static toUserExposedSimple(
    document: IUserDocument
  ): IUserExposedSimple {
    return {
      _id: document._id.toString(),
      avatar: document.avatar,
      createdAt: document.createdAt.getTime(),
      updatedAt: document.updatedAt.getTime(),
      email: document.email,
      fullname: document.fullname,
      phone: document.phone,
      role: document.role,
      unit: document.unit,
      username: document.username,
      active: document.active,
      allowAllSeries: document.allowAllSeries,
    };
  }

  public static toUserExposedShort(document: IUserDocument): IUserExposedShort {
    return {
      _id: document._id.toString(),
      avatar: document.avatar,
      fullname: document.fullname,
      unit: document.unit,
    };
  }

  public static toUserExposedDetail(
    document: Omit<IUserDocument, "createdBy" | "updatedBy"> & {
      createdBy?: IUserDocument | null;
      updatedBy?: IUserDocument | null;
    }
  ): IUserExposedDetail {
    let createdBy: IUserExposedShort | null = null;
    let updatedBy: IUserExposedShort | null = null;
    if (document.createdBy != null && document.populated("createdBy")) {
      createdBy = UserController.toUserExposedShort(document.createdBy);
    }
    if (document.updatedBy != null && document.populated("updatedBy")) {
      updatedBy = UserController.toUserExposedShort(document.updatedBy);
    }

    return {
      _id: document._id.toString(),
      avatar: document.avatar,
      email: document.email,
      fullname: document.fullname,
      phone: document.phone,
      role: document.role,
      unit: document.unit,
      username: document.username,
      active: document.active,
      createdAt: document.createdAt.getTime(),
      updatedAt: document.updatedAt.getTime(),
      createdBy,
      updatedBy,
      allowAllSeries: document.allowAllSeries,
    };
  }

  public static toAccountRequestExposedSimple(
    document: IAccountRequestDocument
  ): IAccountRequestExposedSimple {
    return {
      _id: document._id.toString(),
      role: document.role,
      avatar: document.avatar,
      email: document.email,
      fullname: document.fullname,
      phone: document.phone,
      unit: document.unit,
      username: document.username,
      createdAt: document.createdAt.getTime(),
      updatedAt: document.updatedAt.getTime(),
      approvedAt: document.approvedAt && document.approvedAt.getTime(),
    };
  }

  public static toAccountRequestExposedDetail(
    document: Omit<IAccountRequestDocument, "updatedBy" | "approvedBy"> & {
      updatedBy?: IUserDocument | null;
      approvedBy?: IUserDocument | null;
    }
  ): IAccountRequestExposedDetail {
    let updatedBy: IUserExposedShort | null = null;
    let approvedBy: IUserExposedShort | null = null;
    if (document.updatedBy != null && document.populated("updatedBy")) {
      updatedBy = UserController.toUserExposedShort(document.updatedBy);
    }
    if (document.approvedBy != null && document.populated("approvedBy")) {
      approvedBy = UserController.toUserExposedShort(document.approvedBy);
    }
    return {
      _id: document._id.toString(),
      role: document.role,
      avatar: document.avatar,
      email: document.email,
      fullname: document.fullname,
      phone: document.phone,
      unit: document.unit,
      username: document.username,
      createdAt: document.createdAt.getTime(),
      updatedAt: document.updatedAt.getTime(),
      approvedAt: document.approvedAt && document.approvedAt.getTime(),
      status: document.status,
      approvedBy,
      updatedBy,
    };
  }

  /**
   * Validate before login
   * @param req
   */
  private static validateLoginRequest(
    req: Request<{}, {}, ILoginRequestBody, {}>
  ): ILoginData {
    const { password, username } = req.body ?? {};
    const vUsername = assertUsername(username, "Username not found or invalid");
    const vPassword = assertPassword(password, "Password not found or invalid");

    return {
      username: vUsername,
      password: vPassword,
    };
  }

  async login(
    req: Request<{}, {}, ILoginRequestBody, {}>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const loginData = UserController.validateLoginRequest(req);

      const data = await userServiceInstance.login(
        loginData.username,
        loginData.password
      );

      /**
       * Setup cookie
       */
      res.cookie(ECookieKey.REFRESH_TOKEN, data.refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/api/refresh-token",
      });
      res.cookie(ECookieKey.USER_ID, data.user._id.toString(), {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/api/refresh-token",
      });

      activityLogServiceInstance.record({
        action: "LOGIN_SUCCESS",
        category: "AUTH",
        severity: "INFO",
        actorId: data.user._id.toString(),
        actorUsername: data.user.username,
        actorFullname: data.user.fullname ?? null,
        target: data.user.username,
        summary: `Đăng nhập thành công (${data.user.username})`,
      });

      return Controller.sendJsonData(res, {
        user: UserController.toUserExposedSimple(data.user),
        accessToken: data.accessToken,
      });
    } catch (error) {
      const attemptedUsername =
        typeof req.body?.username === "string" ? req.body.username : "unknown";
      activityLogServiceInstance.record({
        action: "LOGIN_FAILED",
        category: "AUTH",
        severity: "WARNING",
        actorId: null,
        actorUsername: attemptedUsername,
        target: attemptedUsername,
        summary: `Đăng nhập thất bại (${attemptedUsername})`,
      });
      return next(error);
    }
  }

  async logout(
    _req: Request<{}, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    try {
      res.clearCookie(ECookieKey.USER_ID, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        path: "/api/refresh-token",
      });
      res.clearCookie(ECookieKey.REFRESH_TOKEN, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        path: "/api/refresh-token",
      });
      return Controller.sendJsonData(res, {
        ok: true,
      });
    } catch (error) {
      return next(error);
    }
  }

  async refreshToken(
    req: Request<{}, {}, {}, { token?: string }>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const cookieUserId = req.cookies[ECookieKey.USER_ID];
      const cookieRefreshToken = req.cookies[ECookieKey.REFRESH_TOKEN];
      if (
        cookieUserId == null ||
        !mongoose.Types.ObjectId.isValid(cookieUserId)
      ) {
        throw new AuthorizationError({
          message: "User Id not found or invalid",
          errCode: EInternalErrorCode.TOKEN_INVALID,
        });
      }

      const data = await userServiceInstance.refreshToken(
        cookieUserId,
        cookieRefreshToken
      );
      return Controller.sendJsonData(res, {
        accessToken: data.accessToken,
      });
    } catch (error) {
      return next(error);
    }
  }

  private static validateChangeUserInfoRequest(
    req: Request<{ userId?: string }, {}, IChangeUserInfoRequest, {}>
  ): IUserUpdatable {
    const body = req.body;
    const avatar = body.avatar ? assertString(body.avatar) : undefined;
    const email = body.email ? assertString(body.email) : undefined;
    const fullname = body.fullname ? assertString(body.fullname) : undefined;
    const phone = body.phone ? assertString(body.phone) : undefined;
    const unit = body.unit ? assertString(body.unit) : undefined;
    const role = body.role != null ? assertRole(body.role) : undefined;
    const active = body.active != null ? Boolean(body.active) : undefined;
    const allowAllSeries =
      body.allowAllSeries != null ? Boolean(body.allowAllSeries) : undefined;

    const series =
      body.series != null ? assertArrayObjectId(body.series) : undefined;
    return {
      avatar,
      email,
      fullname,
      phone,
      unit,
      role,
      active,
      allowAllSeries,
      series,
    };
  }
  async changeUserInfo(
    req: Request<{ userId?: string }, {}, IChangeUserInfoRequest, {}>,
    res: Response,
    next: NextFunction
  ) {
    const userId = req.params.userId;
    if (!userId) {
      throw toNotFoundError("userId");
    }
    const authContext = req.authContext;
    try {
      const userDB = await userServiceInstance.getById(userId);
      // Admin can not update other admin
      if (
        userDB != null &&
        userDB.role === EUserRole.ADMIN &&
        authContext._id !== userDB._id.toString()
      ) {
        return next(
          new AuthorizationError({
            message: "Cannot update other admin info",
            errCode: EInternalErrorCode.NO_PERMISSION,
          })
        );
      }

      const data = UserController.validateChangeUserInfoRequest(req);
      const updated = await userServiceInstance.updateInfo(
        userId,
        data,
        req.authContext
      );

      const exposed = UserController.toUserExposedSimple(updated);
      // To Socket
      SocketWorkerService.instance.send(
        ESocketEventServer.AN_USER_CHANGED,
        exposed
      );

      const changedFields = Object.keys(data).filter(
        (k) => data[k as keyof IUserUpdatable] !== undefined
      );
      activityLogServiceInstance.record({
        action: "UPDATE_USER",
        category: "ACCOUNT",
        severity: changedFields.some((f) =>
          ["role", "active", "allowAllSeries", "series"].includes(f)
        )
          ? "WARNING"
          : "INFO",
        actorId: authContext._id,
        target: exposed.username,
        summary: `Cập nhật tài khoản ${exposed.username}${changedFields.length > 0 ? ` (${changedFields.join(", ")})` : ""}`,
        metadata: { changedFields },
      });

      return Controller.sendJsonData(res, exposed);
    } catch (error) {
      return next(error);
    }
  }

  async changePassword(
    req: Request<{ userId?: string }, {}, { password?: string }, {}>,
    res: Response,
    next: NextFunction
  ) {
    const userId = req.params.userId;
    if (!userId) {
      return next(toNotFoundError("userId"));
    }
    const password = req.body.password;
    if (password == null || typeof password !== "string") {
      return next(toNotFoundError("password"));
    }
    const authContext = req.authContext;
    if (authContext.role !== EUserRole.ADMIN && authContext._id !== userId) {
      return next(
        new AuthorizationError({
          message: "Only admin or current user can change password",
          errCode: EInternalErrorCode.NO_PERMISSION,
        })
      );
    }
    try {
      const updated = await userServiceInstance.changePassword(
        userId,
        password,
        authContext
      );
      const exposed = UserController.toUserExposedSimple(updated);

      // To Socket
      SocketWorkerService.instance.send(
        ESocketEventServer.AN_USER_CHANGED,
        exposed
      );

      activityLogServiceInstance.record({
        action: "CHANGE_PASSWORD",
        category: "ACCOUNT",
        severity: "WARNING",
        actorId: authContext._id,
        target: exposed.username,
        summary:
          authContext._id === userId
            ? `Tự đổi mật khẩu tài khoản ${exposed.username}`
            : `Đổi mật khẩu cho tài khoản ${exposed.username}`,
      });

      return Controller.sendJsonData(res, exposed);
    } catch (error) {
      return next();
    }
  }

  async deleteUser(
    req: Request<{ userId?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    const userId = req.params.userId;
    if (!userId) {
      return next(toNotFoundError("userId"));
    }

    try {
      const userDB = await userServiceInstance.getById(userId);

      // Can not remove admin account
      if (userDB != null && userDB.role === EUserRole.ADMIN) {
        return next(
          new AuthorizationError({
            message: "Can not remove admin account",
            errCode: EInternalErrorCode.NO_PERMISSION,
          })
        );
      }

      const deleted = await userServiceInstance.removeUser(userId);

      const exposed = UserController.toUserExposedSimple(deleted);
      // To Socket
      SocketWorkerService.instance.send(
        ESocketEventServer.AN_USER_REMOVED,
        exposed
      );

      activityLogServiceInstance.record({
        action: "DELETE_USER",
        category: "ACCOUNT",
        severity: "DANGER",
        actorId: req.authContext._id,
        target: exposed.username,
        summary: `Xóa tài khoản ${exposed.username}${exposed.fullname ? ` (${exposed.fullname})` : ""}`,
      });

      return Controller.sendJsonData(res, exposed);
    } catch (error) {
      return next(error);
    }
  }

  async getUser(
    req: Request<{ userId?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    const userId = req.params.userId;
    if (!userId) {
      return next(toNotFoundError("userId"));
    }
    try {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return next(
          new ResourceNotFoundError({
            message: `No user with id ${userId} found`,
            errCode: EInternalErrorCode.NOT_FOUND,
          })
        );
      }
      const userDB = await userServiceInstance.getDetailById(userId);
      if (userDB == null) {
        return next(
          new ResourceNotFoundError({
            message: `No user with id ${userId} found`,
            errCode: EInternalErrorCode.NOT_FOUND,
          })
        );
      }
      return Controller.sendJsonData(
        res,
        UserController.toUserExposedDetail(userDB)
      );
    } catch (error) {
      return next(error);
    }
  }

  async getUserSeries(
    req: Request<{ userId?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    const userId = req.params.userId;
    if (!userId) {
      return next(toNotFoundError("userId"));
    }
    try {
      const series = await userServiceInstance.getUserSeries(userId);
      return Controller.sendJsonData(
        res,
        series.map((s) => SeriController.toSeriExposedSimple(s))
      );
    } catch (error) {
      return next(error);
    }
  }

  private static validateRegisterUserRequest(
    req: Request<{}, {}, IRegisterUserInfoRequest, {}>
  ): IAccountRequest {
    const body = req.body;
    const username = assertUsername(body.username);
    const email = assertEmail(body.email);
    const fullname = assertString(body.fullname);
    const avatar = body.avatar ? assertString(body.avatar) : null;
    const password = assertPassword(body.password);
    const phone = assertPhone(body.phone);
    const role = assertRole(body.role);
    const unit = body.unit ? assertString(body.unit) : null;
    return {
      avatar,
      email,
      fullname,
      password,
      phone,
      role,
      unit,
      username,
    };
  }
  async registerUser(
    req: Request<{}, {}, IRegisterUserInfoRequest, {}>,
    res: Response,
    next: NextFunction
  ) {
    const authContext = req.authContext;
    if (authContext != null && authContext.role !== EUserRole.ADMIN) {
      return next(
        new AuthorizationError({
          message: "Only admin can create account",
          errCode: EInternalErrorCode.NO_PERMISSION,
        })
      );
    }
    try {
      const data = UserController.validateRegisterUserRequest(req);
      if (authContext != null) {
        const registered = await userServiceInstance.adminRegister(
          data,
          authContext
        );

        const exposed = UserController.toUserExposedSimple(registered);

        // To Socket
        SocketWorkerService.instance.send(
          ESocketEventServer.AN_USER_CREATED,
          exposed
        );

        // Send Email
        MailServiceHandler.instance.accountCreated(registered, data);

        activityLogServiceInstance.record({
          action: "CREATE_USER",
          category: "ACCOUNT",
          severity: "INFO",
          actorId: authContext._id,
          target: exposed.username,
          summary: `Tạo tài khoản mới ${exposed.username} (${exposed.role === EUserRole.ADMIN ? "Admin" : "Người dùng"})`,
          metadata: { role: exposed.role },
        });

        return Controller.sendJsonData(res, exposed);
      } else {
        const registered = await userServiceInstance.guestRegister(data);

        const exposed =
          UserController.toAccountRequestExposedSimple(registered);
        // To Socket
        SocketWorkerService.instance.send(
          ESocketEventServer.AN_ACCOUNT_REQUEST_CREATED,
          exposed
        );
        return Controller.sendJsonData(res, exposed);
      }
    } catch (error) {
      return next(error);
    }
  }

  async confirmAccountRequest(
    req: Request<{ requestId?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    const requestId = req.params.requestId;
    if (!requestId) {
      return next(toNotFoundError("requestId"));
    }
    const authContext = req.authContext;
    try {
      const { request, user } = await userServiceInstance.approveAccountRequest(
        requestId,
        authContext
      );
      const exposedRequest =
        UserController.toAccountRequestExposedSimple(request);
      const exposedUser = UserController.toUserExposedSimple(user);

      // To Socket
      SocketWorkerService.instance.send(
        ESocketEventServer.AN_ACCOUNT_REQUEST_APPROVED,
        exposedRequest
      );
      SocketWorkerService.instance.send(
        ESocketEventServer.AN_USER_CREATED,
        exposedUser
      );

      // To Mailer
      MailServiceHandler.instance.accountApproved(request);

      activityLogServiceInstance.record({
        action: "APPROVE_ACCOUNT_REQUEST",
        category: "ACCOUNT",
        severity: "INFO",
        actorId: authContext._id,
        target: exposedRequest.username,
        summary: `Phê duyệt yêu cầu đăng ký ${exposedRequest.username}${exposedRequest.fullname ? ` (${exposedRequest.fullname})` : ""}`,
        metadata: { role: exposedRequest.role },
      });

      return Controller.sendJsonData(res, exposedRequest);
    } catch (error) {
      return next(error);
    }
  }

  async removeAccountRequest(
    req: Request<{ requestId?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    const requestId = req.params.requestId;
    if (!requestId) {
      return next(toNotFoundError("requestId"));
    }
    try {
      const removed = await userServiceInstance.removeAccountRequest(requestId);
      const exposed = UserController.toAccountRequestExposedSimple(removed);

      // To Socket
      SocketWorkerService.instance.send(
        ESocketEventServer.AN_ACCOUNT_REQUEST_REMOVED,
        exposed
      );

      activityLogServiceInstance.record({
        action: "DELETE_ACCOUNT_REQUEST",
        category: "ACCOUNT",
        severity: "WARNING",
        actorId: req.authContext._id,
        target: exposed.username,
        summary: `Xóa yêu cầu đăng ký tài khoản ${exposed.username}`,
      });

      return Controller.sendJsonData(res, exposed);
    } catch (error) {
      return next(error);
    }
  }

  private static validateGetAccountRequestListRequest(
    _req: Request<{}, {}, {}, IGetAccountRequestListQuery>
  ): IAccountRequestQuery {
    // Todo:
    return {
      skip: 0,
      limit: Number.MAX_SAFE_INTEGER,
    };
  }
  public async getAccountRequestList(
    req: Request<{}, {}, {}, IGetAccountRequestListQuery>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const query = UserController.validateGetAccountRequestListRequest(req);
      const data = await userServiceInstance.getAccountRequestList(query);
      return Controller.sendJsonData(
        res,
        data.map((d) => UserController.toAccountRequestExposedDetail(d))
      );
    } catch (error) {
      return next(error);
    }
  }

  private static validateSearchUsersRequest(
    req: Request<{}, {}, {}, ISearchUsersRequestQuery>
  ): IUserSearchQuery {
    const { email, fullname, limit, phone, skip, unit } = req.query;

    const _skip = skip ? assertNumber(skip) : 0;
    const _limit = limit ? assertNumber(limit) : 20;

    return {
      email,
      fullname,
      limit: _limit,
      phone: phone,
      skip: _skip,
      unit,
    };
  }

  public async searchUsers(
    req: Request<{}, {}, {}, ISearchUsersRequestQuery>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const query = UserController.validateSearchUsersRequest(req);
      const list = await userServiceInstance.searchUsers(query);
      return Controller.sendJsonData(
        res,
        list.map((l) => UserController.toUserExposedDetail(l))
      );
    } catch (error) {
      return next(error);
    }
  }
}

export const userControllerInstance = new UserController();
