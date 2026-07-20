import { NextFunction, Request, Response } from "express";
import {
  assertObject,
  assertSeriValue,
  assertString,
  assertStringOrNull,
  AuthorizationError,
  EInternalErrorCode,
  ESocketEventServer,
  InvalidDataError,
  ISeri,
  toNotFoundError,
} from "../data";
import {
  IRestoreSeriOptions,
  restoreServiceInstance,
  SeriService,
  SocketWorkerService,
} from "../services";
import { ISeriDocument, IUserDocument } from "../db/model";
import { Controller } from "./controller";
import { IUserExposedSimple, UserController } from "./user";

type ISeriBody = {
  [key in keyof ISeri]?: unknown | null;
};

export interface ISeriExposedSimple
  extends Pick<ISeriDocument, "value" | "unit" | "phone"> {
  _id: string;
  createdAt: number;
  updatedAt: number;
}

export interface ISeriExposedDetail
  extends Pick<ISeriDocument, "value" | "unit" | "phone"> {
  _id: string;
  createdAt: number;
  updatedAt: number;
  createdBy: IUserExposedSimple | null;
  updatedBy: IUserExposedSimple | null;
}

export interface IImportDataBody {
  data: ISeri[];
  options: IRestoreSeriOptions;
}

export class SeriController extends Controller {
  public static toSeriExposedSimple(
    document: ISeriDocument
  ): ISeriExposedSimple {
    return {
      _id: document._id.toString(),
      value: document.value,
      phone: document.phone,
      unit: document.unit,
      createdAt: document.createdAt.getTime(),
      updatedAt: document.updatedAt.getTime(),
    };
  }

  public static toSeriExposedDetail(
    document: Omit<ISeriDocument, "createdBy" | "updatedBy"> & {
      createdBy?: IUserDocument | null;
      updatedBy?: IUserDocument | null;
    }
  ): ISeriExposedDetail {
    let createdBy: IUserExposedSimple | null = null;
    let updatedBy: IUserExposedSimple | null = null;
    if (document.createdBy != null && document.populated("createdBy")) {
      createdBy = UserController.toUserExposedSimple(document.createdBy);
    }
    if (document.updatedBy != null && document.populated("updatedBy")) {
      updatedBy = UserController.toUserExposedSimple(document.updatedBy);
    }
    return {
      _id: document._id.toString(),
      value: document.value,
      phone: document.phone,
      unit: document.unit,
      createdAt: document.createdAt.getTime(),
      updatedAt: document.updatedAt.getTime(),
      createdBy,
      updatedBy,
    };
  }

  private static validateCreateSeriRequest(
    req: Request<{}, {}, ISeriBody, {}>
  ): ISeri {
    const value = assertSeriValue(req.body.value);
    const phone = assertString(req.body.phone);
    const unit = assertString(req.body.unit);
    return {
      value,
      phone,
      unit,
    };
  }
  async createSeri(
    req: Request<{}, {}, ISeriBody, {}>,
    res: Response,
    next: NextFunction
  ) {
    const authContext = req.authContext;
    try {
      const data = SeriController.validateCreateSeriRequest(req);
      const seriDB = await SeriService.instance.getSeri(data.value);
      if (seriDB != null) {
        return next(
          new AuthorizationError({
            message: `Seri ${data.value} already existed.`,
            errCode: EInternalErrorCode.RESOURCE_EXISTED,
          })
        );
      }
      const newSeri = await SeriService.instance.createSeri(data, authContext);
      const exposed = SeriController.toSeriExposedSimple(newSeri);

      // To Socket
      SocketWorkerService.instance.send(
        ESocketEventServer.A_SERI_CREATED,
        exposed
      );

      return Controller.sendJsonData(res, exposed);
    } catch (error) {
      return next(error);
    }
  }

  async removeSeri(
    req: Request<{ seri?: string }, {}, {}, { removeData?: string }>,
    res: Response,
    next: NextFunction
  ) {
    const seri = req.params.seri;
    if (!seri) {
      return next(toNotFoundError("seri"));
    }
    try {
      const removed = await SeriService.instance.removeSeri(
        seri,
        req.query.removeData === "true"
      );

      const exposed = SeriController.toSeriExposedSimple(removed);

      // To Socket
      SocketWorkerService.instance.send(
        ESocketEventServer.A_SERI_REMOVED,
        exposed
      );
      return Controller.sendJsonData(res, exposed);
    } catch (error) {
      return next(error);
    }
  }

  async getDetailSeri(
    req: Request<{ seri?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    const seri = req.params.seri;
    if (!seri) {
      return next(toNotFoundError("seri"));
    }
    try {
      const detail = await SeriService.instance.getDetailSeri(seri);
      if (detail == null) {
        return Controller.sendJsonData(res, detail);
      } else {
        return Controller.sendJsonData(
          res,
          SeriController.toSeriExposedDetail(detail)
        );
      }
    } catch (error) {
      return next(error);
    }
  }

  async searchSeri(
    req: Request<{}, {}, {}, { seri?: string }>,
    res: Response,
    next: NextFunction
  ) {
    const seri = req.query.seri ?? "";
    try {
      const searched = await SeriService.instance.search(seri);
      return Controller.sendJsonData(
        res,
        searched.map((s) => SeriController.toSeriExposedDetail(s))
      );
    } catch (error) {
      return next(error);
    }
  }

  private static validateUpdateSeriRequest(
    req: Request<{ seri?: string }, {}, ISeriBody, {}>
  ): ISeri {
    const value = assertString(req.params.seri);
    const phone = assertString(req.body.phone);
    const unit = assertString(req.body.unit);
    return {
      value,
      phone,
      unit,
    };
  }
  async updateSeri(
    req: Request<{ seri?: string }, {}, ISeriBody, {}>,
    res: Response,
    next: NextFunction
  ) {
    const seri = req.params.seri;
    if (!seri) {
      return next(toNotFoundError("seri"));
    }
    const authContext = req.authContext;
    try {
      const data = SeriController.validateUpdateSeriRequest(req);
      req;
      const updated = await SeriService.instance.update(
        seri,
        data,
        authContext
      );
      const exposed = SeriController.toSeriExposedSimple(updated);

      // To Socket
      SocketWorkerService.instance.send(
        ESocketEventServer.A_SERI_UPDATED,
        exposed
      );
      return Controller.sendJsonData(res, exposed);
    } catch (error) {
      return next(error);
    }
  }

  private static validateSeri(data: unknown): ISeri {
    const asserted = assertObject<ISeri>(data);
    return {
      value: assertSeriValue(asserted.value),
      unit: assertStringOrNull(asserted.unit),
      phone: assertStringOrNull(asserted.phone),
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
        const parsed = SeriController.validateSeri(d);
        result.data.push(parsed);
      } catch (error) {
        ++reject;
      }
    }

    // Options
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
      } = SeriController.validateImportDataRequest(req);

      const analyze = await restoreServiceInstance.restoreAllSeri(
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

export const seriControllerInstance = new SeriController();
