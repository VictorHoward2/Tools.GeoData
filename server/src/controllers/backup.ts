import { NextFunction, Request, Response } from "express";
import { IBackupReportDocument, IUserDocument } from "../db/model";
import { Controller } from "./controller";
import { IUserExposedShort, UserController } from "./user";
import {
  assertFullDateString,
  assertNumber,
  assertObjectId,
  assertString,
  assertYearMonthDayString,
  EDateFormat,
  EInternalErrorCode,
  IBackupReport,
  ResourceNotFoundError,
  toNotFoundError,
} from "../data";
import { activityLogServiceInstance, BackupService } from "../services";
import { parse } from "date-fns";
import fs from "fs";
export interface IBackupExposedSimple
  extends Pick<
    IBackupReportDocument,
    "date" | "category" | "status" | "groupId"
  > {
  _id: string;
  runDate: number;

  createdAt: number;
  updatedAt: number;
}

export interface IBackupExposedDetail
  extends Pick<
    IBackupReportDocument,
    "date" | "category" | "status" | "groupId"
  > {
  _id: string;
  runDate: number;

  createdAt: number;
  updatedAt: number;
  createdBy: IUserExposedShort | null;
  updatedBy: IUserExposedShort | null;
}

type ICreateBackupRequestBody = {
  [key in keyof IBackupReport]: any;
} & {
  isRunNow?: unknown;
};

export class BackupController extends Controller {
  static toBackupExposedSimple(
    document: IBackupReportDocument
  ): IBackupExposedSimple {
    return {
      _id: document._id.toString(),
      runDate: document.runDate.getTime(),
      category: document.category,
      createdAt: document.createdAt.getTime(),
      date: document.date,
      groupId: document.groupId,
      status: document.status,
      updatedAt: document.updatedAt.getTime(),
    };
  }

  static toBackupExposedDetail(
    document: Omit<IBackupReportDocument, "createdBy" | "updatedBy"> & {
      createdBy?: IUserDocument | null;
      updatedBy?: IUserDocument | null;
    }
  ): IBackupExposedDetail {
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
      runDate: document.runDate.getTime(),
      category: document.category,
      createdAt: document.createdAt.getTime(),
      date: document.date,
      groupId: document.groupId,
      status: document.status,
      updatedAt: document.updatedAt.getTime(),
      createdBy,
      updatedBy,
    };
  }

  private static validateCreateBackupRequest(
    req: Request<{}, {}, ICreateBackupRequestBody, {}>
  ): IBackupReport {
    const body = req.body;
    const category = assertNumber(body.category);
    const date = assertYearMonthDayString(body.date);
    const runDate = assertFullDateString(body.runDate);

    return {
      category,
      date: date,
      runDate: parse(runDate, EDateFormat.FULL_DATE, new Date()),
    };
  }
  async createBackup(
    req: Request<{}, {}, ICreateBackupRequestBody, {}>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const data = BackupController.validateCreateBackupRequest(req);
      const isRunNow = Boolean(req.body.isRunNow);

      const backups = await BackupService.instance.createBackup(
        data,
        isRunNow,
        req.authContext
      );

      activityLogServiceInstance.record({
        action: "CREATE_BACKUP",
        category: "BACKUP",
        severity: "INFO",
        actorId: req.authContext._id,
        target: data.date,
        summary: `Tạo lịch sao lưu ngày ${data.date}${isRunNow ? " (chạy ngay)" : ""}`,
        metadata: { category: data.category, isRunNow, count: backups.length },
      });

      return Controller.sendJsonData(
        res,
        backups.map((b) => BackupController.toBackupExposedSimple(b))
      );
    } catch (error) {
      return next(error);
    }
  }

  async runBackup(
    req: Request<{ backupId?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    const backupId = req.params.backupId;
    if (!backupId) {
      return next(toNotFoundError("backupId"));
    }
    try {
      assertObjectId(backupId);
      BackupService.instance.runBackup(backupId, req.authContext);

      activityLogServiceInstance.record({
        action: "RUN_BACKUP",
        category: "BACKUP",
        severity: "INFO",
        actorId: req.authContext._id,
        target: backupId,
        summary: `Chạy thủ công bản sao lưu ${backupId}`,
      });

      return Controller.sendJsonData(res, { status: "waiting" });
    } catch (error) {
      return next(error);
    }
  }

  async cancelBackup(
    req: Request<{ backupId?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    const backupId = req.params.backupId;
    if (!backupId) {
      return next(toNotFoundError("backupId"));
    }
    try {
      assertObjectId(backupId);
      const canceled = await BackupService.instance.cancelBackup(
        backupId,
        req.authContext
      );

      activityLogServiceInstance.record({
        action: "CANCEL_BACKUP",
        category: "BACKUP",
        severity: "WARNING",
        actorId: req.authContext._id,
        target: canceled.date,
        summary: `Hủy bản sao lưu ngày ${canceled.date}`,
        metadata: { backupId },
      });

      return Controller.sendJsonData(
        res,
        BackupController.toBackupExposedSimple(canceled)
      );
    } catch (error) {
      return next(error);
    }
  }

  async pendingBackup(
    req: Request<{ backupId?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    const backupId = req.params.backupId;
    if (!backupId) {
      return next(toNotFoundError("backupId"));
    }

    try {
      assertObjectId(backupId);
      const pending = await BackupService.instance.pendingBackup(
        backupId,
        req.authContext
      );

      activityLogServiceInstance.record({
        action: "PENDING_BACKUP",
        category: "BACKUP",
        severity: "INFO",
        actorId: req.authContext._id,
        target: pending.date,
        summary: `Đưa bản sao lưu ngày ${pending.date} về trạng thái chờ`,
        metadata: { backupId },
      });

      return Controller.sendJsonData(
        res,
        BackupController.toBackupExposedSimple(pending)
      );
    } catch (error) {
      return next(error);
    }
  }

  async removeBackup(
    req: Request<{ backupId?: string }, {}, {}, { removeFile?: string }>,
    res: Response,
    next: NextFunction
  ) {
    const backupId = req.params.backupId;
    if (!backupId) {
      return next(toNotFoundError("backupId"));
    }

    try {
      assertObjectId(backupId);
      const removeFile = req.query.removeFile === "true";
      const removed = await BackupService.instance.removeBackup(
        backupId,
        removeFile
      );

      activityLogServiceInstance.record({
        action: "DELETE_BACKUP",
        category: "BACKUP",
        severity: removeFile ? "DANGER" : "WARNING",
        actorId: req.authContext._id,
        target: removed.date,
        summary: `Xóa bản sao lưu ngày ${removed.date}${removeFile ? " (kèm xóa file)" : ""}`,
        metadata: { backupId, removeFile },
      });

      return Controller.sendJsonData(
        res,
        BackupController.toBackupExposedSimple(removed)
      );
    } catch (error) {
      return next(error);
    }
  }

  async getAllBackups(
    _req: Request<{}, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const founds = await BackupService.instance.getAll();

      return Controller.sendJsonData(
        res,
        founds.map((found) => BackupController.toBackupExposedDetail(found))
      );
    } catch (error) {
      return next(error);
    }
  }

  async getBackup(
    req: Request<{ backupId?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    const backupId = req.params.backupId;
    if (!backupId) {
      return next(toNotFoundError("backupId"));
    }
    try {
      assertObjectId(backupId);

      const found = await BackupService.instance.getById(backupId);

      if (found == null) {
        return next(
          new ResourceNotFoundError({
            errCode: EInternalErrorCode.NOT_FOUND,
            message: `No backup with id ${backupId} found`,
          })
        );
      }

      return Controller.sendJsonData(
        res,
        BackupController.toBackupExposedDetail(found)
      );
    } catch (error) {
      return next(error);
    }
  }

  async getBackupDetails(
    req: Request<{ backupId?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    const backupId = req.params.backupId;
    if (!backupId) {
      return next(toNotFoundError("backupId"));
    }
    try {
      assertObjectId(backupId);
      const details = await BackupService.instance.getDetails(backupId);
      return Controller.sendJsonData(res, details);
    } catch (error) {
      return next(error);
    }
  }

  async downloadDataFile(
    req: Request<{ backupId?: string; uuid?: string }, {}, {}, {}>,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { backupId, uuid } = req.params;
      assertObjectId(backupId);
      assertString(uuid);

      const { name, path } = await BackupService.instance.getFileInfo(
        backupId!,
        uuid!
      );

      activityLogServiceInstance.record({
        action: "DOWNLOAD_BACKUP_FILE",
        category: "BACKUP",
        severity: "INFO",
        actorId: req.authContext._id,
        target: name,
        summary: `Tải file sao lưu ${name}`,
        metadata: { backupId },
      });

      res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
      res.setHeader("Content-Type", "text/plain");

      const fileStream = fs.createReadStream(path);
      fileStream.on("open", () => {
        fileStream.pipe(res);
      });

      fileStream.on("error", (err) => {
        return next(err);
      });

      fileStream.on("end", () => {
        res.end();
      });

      fileStream.on("error", (err) => {
        return next(err);
      });
    } catch (error) {
      return next(error);
    }
  }
}

export const backupControllerInstance = new BackupController();
