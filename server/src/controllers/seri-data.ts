import { NextFunction, Request, Response } from "express";
import {
  assertDayMonthYearString,
  assertHHMMSSString,
  assertLatitude,
  assertLongitude,
  assertNumber,
  assertObject,
  assertSeriValue,
  assertString,
  AuthorizationError,
  EDateFormat,
  EInternalErrorCode,
  ESocketEventServer,
  EUserRole,
  InvalidDataError,
  ISeriData,
  ResourceNotFoundError,
  toNotFoundError,
} from "../data";
import { User } from "../db/model";
import { compareHash, generateToken, verifyToken } from "../utils";
import {
  activityLogServiceInstance,
  IRestoreSeriDataOptions,
  ISeriDataQuery,
  ISeriDocOrFlat,
  restoreServiceInstance,
  seriDataServiceInstance,
  SeriService,
  SocketWorkerService,
  userServiceInstance,
} from "../services";
import { Controller } from "./controller";
import { parse } from "date-fns";

type IRegisterSeriData = {
  [key in keyof ISeriData]?: string;
} & {
  date?: string;
};

type ISeriDataListQuery = {
  [key in keyof ISeriDataQuery]?: string | null;
};

export interface IImportDataBody {
  data: ISeriData[];
  options: IRestoreSeriDataOptions;
}

export interface ISeriDataExposed extends Omit<ISeriData, "time"> {
  _id: string;
  time: number;
}

export const encodeSeriDataKeys: (keyof ISeriDataExposed)[] = [
  "time",
  "actAlpha",
  "actBeta",
  "actGamma",
  "draDose",
  "latitude",
  "draDoseRate",
  "longitude",
  "mode",
  "neutron",
] as const;

export class SeriDataController extends Controller {
  static toSeriDataArray(docs: ISeriDocOrFlat | ISeriDocOrFlat[]) {
    const rDocs = Array.isArray(docs) ? docs : [docs];
    const result: unknown[] = [];
    for (const doc of rDocs) {
      const exposed = SeriDataController.toSeriDataExposed(doc);
      for (const key of encodeSeriDataKeys) {
        result.push(exposed[key] ?? "");
      }
    }
    return result;
  }

  public static toSeriDataExposed(document: ISeriDocOrFlat): ISeriDataExposed {
    return {
      _id: document._id.toString(),
      actAlpha: document.actAlpha,
      actBeta: document.actBeta,
      actGamma: document.actGamma,
      draDose: document.draDose,
      latitude: document.latitude,
      draDoseRate: document.draDoseRate,
      longitude: document.longitude,
      mode: document.mode,
      neutron: document.neutron,
      seri: document.seri.toString(),
      time: document.time.getTime(),
    };
  }

  private static validateRegisterDataRequest(
    req: Request<{}, {}, {}, IRegisterSeriData>
  ): ISeriData {
    const query = req.query;
    const actAlpha = assertNumber(query.actAlpha);
    const actBeta = assertNumber(query.actBeta);
    const actGamma = assertNumber(query.actGamma);
    const draDose = assertNumber(query.draDose);
    const draDoseRate = assertNumber(query.draDoseRate);
    const latitude = assertLatitude(query.latitude);
    const longitude = assertLongitude(query.longitude);
    const mode = assertNumber(query.mode);
    const neutron = assertNumber(query.neutron);
    const date = assertDayMonthYearString(query.date);
    const time = assertHHMMSSString(query.time);
    const seri = assertSeriValue(query.seri);

    return {
      actAlpha: actAlpha,
      actBeta: actBeta,
      actGamma: actGamma,
      draDose: draDose,
      draDoseRate: draDoseRate,
      latitude: latitude,
      longitude: longitude,
      mode: mode,
      neutron: neutron,
      seri: seri,
      time: parse(`${date} ${time}`, EDateFormat.FULL_DATE_VN, new Date()),
    };
  }
  public async registerData(
    req: Request<{}, {}, {}, IRegisterSeriData>,
    res: Response
  ) {
    try {
      const data = SeriDataController.validateRegisterDataRequest(req);
      const seri = await SeriService.instance.getOrCreate(data.seri);

      // Send for socket service
      const registered = await seriDataServiceInstance.create(
        seri._id.toString(),
        seri.value,
        data
      );
      const exposed = SeriDataController.toSeriDataExposed(registered);
      SocketWorkerService.instance.send(
        ESocketEventServer.NEW_SERI_DATA,
        exposed
      );

      return res.status(200).send("1");
    } catch (error) {
      return res.status(200).send("0");
    }
  }

  private static validateGetSeriDataListRequest(
    req: Request<{ seri?: string }, {}, {}, ISeriDataListQuery>
  ): ISeriDataQuery {
    assertString(req.params.seri);

    const query = req.query;
    const from = query.from ? new Date(assertNumber(query.from)) : undefined;
    const to = query.to ? new Date(assertNumber(query.to)) : undefined;
    const skip = query.skip ? assertNumber(query.skip) : 0;
    const limit = query.limit ? assertNumber(query.limit) : 200;

    return {
      from,
      to,
      limit,
      skip,
    };
  }
  public async getSeriDataList(
    req: Request<{ seri?: string }, {}, {}, ISeriDataListQuery>,
    res: Response,
    next: NextFunction
  ) {
    const seri = req.params.seri;
    if (!seri) {
      return next(toNotFoundError("seri"));
    }
    try {
      const query = SeriDataController.validateGetSeriDataListRequest(req);
      const seri = await SeriService.instance.getSeri(req.params.seri!);
      if (seri == null) {
        return Controller.sendJsonData(res, []);
      }

      // Check permission to get this data
      const { role, _id } = req.authContext;
      if (role !== EUserRole.ADMIN) {
        const hasPermission = await userServiceInstance.hasSeriPermission(
          _id,
          seri._id.toString()
        );
        if (!hasPermission) {
          return next(
            new AuthorizationError({
              errCode: EInternalErrorCode.NO_PERMISSION,
              message: "No permission.",
            })
          );
        }
      }

      // Get the data
      const data = await seriDataServiceInstance.getData(seri.value, query);
      return Controller.sendMsgPackData(res, {
        keys: encodeSeriDataKeys,
        data: SeriDataController.toSeriDataArray(data),
      });
    } catch (error) {
      return next(error);
    }
  }

  public async getLatestRecords(
    _req: Request<{}, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const latests = await seriDataServiceInstance.getLatestRecords();

      return Controller.sendJsonData(
        res,
        latests.map((l) => SeriDataController.toSeriDataExposed(l))
      );
    } catch (error) {
      return next(error);
    }
  }

  private static validateSeriData(data: unknown): ISeriData {
    const asserted = assertObject<ISeriData>(data);
    return {
      actAlpha: assertNumber(asserted.actAlpha),
      actBeta: assertNumber(asserted.actBeta),
      actGamma: assertNumber(asserted.actGamma),
      draDose: assertNumber(asserted.draDose),
      draDoseRate: assertNumber(asserted.draDoseRate),
      latitude: assertLatitude(asserted.latitude),
      longitude: assertLongitude(asserted.longitude),
      mode: assertNumber(asserted.mode),
      neutron: assertNumber(asserted.neutron),
      time: new Date(assertString(asserted.time)),
      seri: assertSeriValue(asserted.seri),
    };
  }
  private static validateImportDataRequest(
    req: Request<{}, {}, IImportDataBody, {}>
  ) {
    const result: IImportDataBody = {
      data: [],
      options: {},
    };
    const { data, options } = req.body ?? {};
    if (
      !data ||
      !options ||
      !Array.isArray(data) ||
      typeof options !== "object"
    ) {
      throw new InvalidDataError({
        errCode: EInternalErrorCode.INVALID_FORMAT,
        message: "Data invalid",
      });
    }

    // Data
    let reject: number = 0;
    for (const d of data) {
      try {
        const parsed = SeriDataController.validateSeriData(d);
        result.data.push(parsed);
      } catch (error) {
        ++reject;
      }
    }

    // Options
    result.options.delete = Boolean(options.delete);
    result.options.initSeri = Boolean(options.initSeri);
    result.options.merge = Boolean(options.merge);

    return {
      reject,
      result,
    };
  }
  public async importData(
    req: Request<{}, {}, IImportDataBody, {}>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const {
        reject,
        result: { data, options },
      } = SeriDataController.validateImportDataRequest(req);

      const analyze = await restoreServiceInstance.restoreAllSeriData(
        data,
        options
      );
      analyze.reject += reject;

      activityLogServiceInstance.record({
        action: "IMPORT_SERI_DATA",
        category: "DATA",
        severity: options.delete ? "DANGER" : "WARNING",
        actorId: req.authContext._id,
        target: `${data.length} bản ghi`,
        summary: `Import dữ liệu đo (thêm ${analyze.insert}, cập nhật ${analyze.update}, xóa ${analyze.delete}, bỏ qua ${analyze.reject})`,
        metadata: {
          insert: analyze.insert,
          update: analyze.update,
          delete: analyze.delete,
          reject: analyze.reject,
          optionDelete: options.delete,
          optionMerge: options.merge,
          optionInitSeri: options.initSeri,
        },
      });

      return Controller.sendJsonData(res, analyze);
    } catch (error) {
      return next(error);
    }
  }

  public async verifyDeleteReauth(
    req: Request<{}, {}, { password?: unknown }, {}>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const password = req.body?.password;
      if (typeof password !== "string" || password.length === 0) {
        return next(
          new InvalidDataError({
            errCode: EInternalErrorCode.FIELD_NOT_FOUND,
            message: "Password is required.",
          })
        );
      }

      const user = await User.findById(req.authContext._id);
      if (!user || !user.active || user.role !== EUserRole.ADMIN) {
        return next(
          new AuthorizationError({
            errCode: EInternalErrorCode.NO_PERMISSION,
            message: "No permission.",
          })
        );
      }

      const isMatch = compareHash(password, user.password);
      if (!isMatch) {
        activityLogServiceInstance.record({
          action: "DATA_DELETE_REAUTH_FAILED",
          category: "DATA",
          severity: "WARNING",
          actorId: user._id.toString(),
          actorUsername: user.username,
          actorFullname: user.fullname ?? null,
          target: "manage-data",
          summary: `Nhập sai mật khẩu khi mở khóa trang xóa dữ liệu`,
        });
        return next(
          new AuthorizationError({
            errCode: EInternalErrorCode.LOGIN_PASSWORD_INCORRECT,
            message: "Password incorrect.",
          })
        );
      }

      activityLogServiceInstance.record({
        action: "DATA_DELETE_REAUTH_SUCCESS",
        category: "DATA",
        severity: "INFO",
        actorId: user._id.toString(),
        actorUsername: user.username,
        actorFullname: user.fullname ?? null,
        target: "manage-data",
        summary: `Xác thực thành công để mở khóa trang xóa dữ liệu (10 phút)`,
      });

      const expiresInMs = 10 * 60 * 1000;
      const reauthToken = generateToken(
        {
          purpose: "DELETE_SERI_DATA",
          userId: user._id.toString(),
        },
        "10m"
      );

      return Controller.sendJsonData(res, {
        reauthToken,
        expiresAt: Date.now() + expiresInMs,
      });
    } catch (error) {
      return next(error);
    }
  }

  private static parseOptionalRange(query: {
    from?: string | null;
    to?: string | null;
  }): { from?: Date; to?: Date } {
    const from =
      query.from != null && query.from !== ""
        ? new Date(assertNumber(query.from))
        : undefined;
    const to =
      query.to != null && query.to !== ""
        ? new Date(assertNumber(query.to))
        : undefined;

    if (from && Number.isNaN(from.getTime())) {
      throw new InvalidDataError({
        errCode: EInternalErrorCode.INVALID_FORMAT,
        message: "Invalid from timestamp.",
      });
    }
    if (to && Number.isNaN(to.getTime())) {
      throw new InvalidDataError({
        errCode: EInternalErrorCode.INVALID_FORMAT,
        message: "Invalid to timestamp.",
      });
    }
    if (from && to && from.getTime() > to.getTime()) {
      throw new InvalidDataError({
        errCode: EInternalErrorCode.INVALID_FORMAT,
        message: "From timestamp cannot be greater than to timestamp.",
      });
    }
    return { from, to };
  }

  public async countSeriData(
    req: Request<{ seri?: string }, {}, {}, { from?: string; to?: string }>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const seriValue = assertString(req.params.seri);
      const { from, to } = SeriDataController.parseOptionalRange(req.query);

      const seri = await SeriService.instance.getSeri(seriValue);
      if (seri == null) {
        return next(
          new ResourceNotFoundError({
            errCode: EInternalErrorCode.NO_SERI_VALUE_FOUND,
            message: `Seri ${seriValue} not found.`,
          })
        );
      }

      const count = await seriDataServiceInstance.countData(seri.value, {
        from,
        to,
      });

      return Controller.sendJsonData(res, {
        seri: seri.value,
        count,
        from: from?.getTime() ?? null,
        to: to?.getTime() ?? null,
      });
    } catch (error) {
      return next(error);
    }
  }

  public async deleteSeriData(
    req: Request<
      { seri?: string },
      {},
      { confirmText?: unknown; from?: string | number | null; to?: string | number | null },
      { from?: string; to?: string; confirmText?: string }
    >,
    res: Response,
    next: NextFunction
  ) {
    try {
      const reauthHeader = req.header("x-reauth-token");
      if (!reauthHeader) {
        return next(
          new AuthorizationError({
            errCode: EInternalErrorCode.TOKEN_MISSING,
            message: "Re-authentication token is required.",
          })
        );
      }

      const decoded = verifyToken(reauthHeader);
      if (
        !decoded ||
        typeof decoded !== "object" ||
        decoded.data?.purpose !== "DELETE_SERI_DATA" ||
        decoded.data?.userId !== req.authContext._id
      ) {
        return next(
          new AuthorizationError({
            errCode: EInternalErrorCode.TOKEN_INVALID,
            message: "Re-authentication token invalid or expired.",
          })
        );
      }

      const seriValue = assertString(req.params.seri);
      const seri = await SeriService.instance.getSeri(seriValue);
      if (seri == null) {
        return next(
          new ResourceNotFoundError({
            errCode: EInternalErrorCode.NO_SERI_VALUE_FOUND,
            message: `Seri ${seriValue} not found.`,
          })
        );
      }

      const confirmTextRaw = req.body?.confirmText ?? req.query?.confirmText;
      if (typeof confirmTextRaw !== "string" || confirmTextRaw.trim() !== seri.value) {
        return next(
          new InvalidDataError({
            errCode: EInternalErrorCode.INVALID_FORMAT,
            message: "Confirmation text must match device seri.",
          })
        );
      }

      const fromRaw = req.body?.from ?? req.query?.from;
      const toRaw = req.body?.to ?? req.query?.to;
      const { from, to } = SeriDataController.parseOptionalRange({
        from: fromRaw != null ? String(fromRaw) : null,
        to: toRaw != null ? String(toRaw) : null,
      });

      const deletedCount = await seriDataServiceInstance.removeDataByFilter(seri, {
        from,
        to,
      });

      console.log(
        "[DATA_DELETE]",
        JSON.stringify({
          userId: req.authContext._id,
          seri: seri.value,
          from: from?.toISOString() ?? null,
          to: to?.toISOString() ?? null,
          deletedCount,
          at: new Date().toISOString(),
        })
      );

      activityLogServiceInstance.record({
        action: "DELETE_SERI_DATA",
        category: "DATA",
        severity: "DANGER",
        actorId: req.authContext._id,
        target: seri.value,
        summary: `Xóa vĩnh viễn ${deletedCount} bản ghi dữ liệu đo của thiết bị ${seri.value}`,
        metadata: {
          deletedCount,
          from: from?.toISOString() ?? null,
          to: to?.toISOString() ?? null,
        },
      });

      return Controller.sendJsonData(res, {
        seri: seri.value,
        deletedCount,
        from: from?.getTime() ?? null,
        to: to?.getTime() ?? null,
      });
    } catch (error) {
      return next(error);
    }
  }
}

export const seriDataControllerInstance = new SeriDataController();
