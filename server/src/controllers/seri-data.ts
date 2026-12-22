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
  toNotFoundError,
} from "../data";
import {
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

      return Controller.sendJsonData(res, analyze);
    } catch (error) {
      return next(error);
    }
  }
}

export const seriDataControllerInstance = new SeriDataController();
