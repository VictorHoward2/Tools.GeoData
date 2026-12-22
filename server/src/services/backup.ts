import { ENV } from "../config";
import {
  IBackupReport,
  EBackupCategory,
  IBackupDetailDataCancel,
  ITokenPayload,
  EBackupStatus,
  IBackupDetail,
  EBackupDetailType,
  EBackupDetailReason,
  IBackupDetailDataTrigger,
  ResourceNotFoundError,
  EInternalErrorCode,
  EDateFormat,
  IBackupDetailDataSuccess,
  IBackupDetailDataError,
  ESocketEventServer,
  AuthorizationError,
  IBackupDetailDataCreated,
  IBackupDetailDataPending,
} from "../data";
import {
  BackupReport,
  IBackupReportDocument,
  ISeriDataDocument,
  ISeriDocument,
  IUserDocument,
  Seri,
} from "../db/model";

import schedule from "node-schedule";
import { LoggerService } from "./logger";
import { format } from "date-fns";
import fs from "fs";
import Papa from "papaparse";
import { randomUUID } from "crypto";
import path from "path";
import { SocketWorkerService } from "./socket-worker";
import { BackupController } from "../controllers";
import { ISeriDocOrFlat, seriDataServiceInstance } from "./seri-data";
import { SeriService } from "./seri";
import { serializeError } from "../utils";

export interface ISeriBackupRow
  extends Pick<ISeriDocument, "value" | "unit" | "phone"> {}

export interface ISeriDataBackupRow
  extends Pick<
    ISeriDataDocument,
    | "longitude"
    | "latitude"
    | "mode"
    | "draDoseRate"
    | "draDose"
    | "neutron"
    | "actAlpha"
    | "actBeta"
    | "actGamma"
  > {
  time: string; // YYYY/MM/DD HH:mm:ss
  seri: string;
}

interface IBackupRunnerTask {
  auth?: ITokenPayload;
  time: number;
  backupId: string;
}

export class BackupRunnerManager {
  _queue: IBackupRunnerTask[];
  _capacity: number;

  _used: number;

  constructor(capacity = 1) {
    this._queue = [];
    this._capacity = capacity;
    this._used = 0;
  }

  addTask(task: IBackupRunnerTask) {
    this._queue.push(task);
    this.run();
  }

  private async run() {
    if (this._queue.length === 0 || this._used >= this._capacity) {
      return;
    }
    const task = this._queue.shift();
    if (task != null) {
      try {
        ++this._used;
        this.run();
        await this.runTask(task);
      } catch (error) {
        LoggerService.instance.error(
          "An error occurred while running a backup task"
        );
      } finally {
        --this._used;
        this.run();
      }
    }
  }

  async runTask(task: IBackupRunnerTask) {
    const logger = LoggerService.instance;
    const { backupId, time, auth } = task;

    let backup: IBackupReportDocument | null = null;
    try {
      // set running
      backup = await BackupReport.findById(backupId);

      // No backup
      if (backup == null) {
        return true;
      }

      // Running or success
      if (backup.status & (EBackupStatus.RUNNING | EBackupStatus.SUCCESS)) {
        return;
      }

      // Cancel or error
      if (backup.status & (EBackupStatus.CANCEL | EBackupStatus.ERROR)) {
        // It has been updated (canceled) or running and error
        if (backup.updatedAt.getTime() > time) {
          return;
        }
      }

      // Add detail and set running
      const detail: IBackupDetail<IBackupDetailDataTrigger> = {
        type: EBackupDetailType.RUNNING,
        data: {
          userId: auth?._id,
        },
        date: Date.now(),
      };
      backup.status = EBackupStatus.RUNNING;
      backup.details.push(JSON.stringify(detail));
      backup.updatedAt = new Date();
      await backup.save();

      // Socket
      BackupService.pingDetailToSocket(backupId, detail);
      BackupService.pingStatusToSocket(EBackupStatus.RUNNING, backup);

      switch (backup.category) {
        case EBackupCategory.SERI:
          await this.runBackupSeri(backup, auth);
          break;
        case EBackupCategory.SERI_DATA:
          await this.runBackupSeriData(backup, auth);
          break;
        case EBackupCategory.LOGS:
          await this.runBackupLogs(backup, auth);
          break;
      }
      return true;
    } catch (error) {
      logger.error(
        "An error occurred while running backup id " + backupId,
        error
      );
      if (backup) {
        const detail: IBackupDetail<IBackupDetailDataError> = {
          type: EBackupDetailType.ERROR,
          data: {
            error: JSON.stringify(error),
          },
          date: Date.now(),
        };
        backup.status = EBackupStatus.ERROR;
        backup.details.push(JSON.stringify(detail));
        backup.updatedAt = new Date();
        await backup.save();

        // Socket
        BackupService.pingDetailToSocket(backup._id.toString(), detail);
        BackupService.pingStatusToSocket(EBackupStatus.ERROR, backup);
      }

      return false;
    }
  }

  async runBackupSeri(backup: IBackupReportDocument, auth?: ITokenPayload) {
    const uuid = randomUUID();
    const series = await Seri.find().exec();
    const rows = series.map((s) => BackupService.toSeriBackupRow(s));
    const csv = Papa.unparse(rows, {
      quotes: true,
    });

    // Create folder
    BackupService.createFolder(ENV.BACKUP_FOLDER_PATH, backup._id.toString());
    // Backup
    fs.writeFileSync(BackupService.toBackupFilePath(backup, uuid), csv, "utf8");

    const detail: IBackupDetail<IBackupDetailDataSuccess> = {
      type: EBackupDetailType.SUCCESS,
      data: {
        backupId: backup._id.toString(),
        count: rows.length,
        date: format(new Date(), EDateFormat.FULL_DATE),
        uuid: uuid,
      },
      date: Date.now(),
    };
    backup.status = EBackupStatus.SUCCESS;
    backup.details.push(JSON.stringify(detail));
    backup.updatedAt = new Date();
    if (auth) {
      backup.updatedBy = auth._id;
    }
    await backup.save();
    // Socket
    BackupService.pingDetailToSocket(backup._id.toString(), detail);
    BackupService.pingStatusToSocket(EBackupStatus.SUCCESS, backup);
  }

  async runBackupSeriData(backup: IBackupReportDocument, auth?: ITokenPayload) {
    const uuid = randomUUID();
    const start = new Date(backup.date);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const datum = await seriDataServiceInstance.findAllByTimeRange(start, end);

    const series = await SeriService.instance.getAll();
    const seriIdToValue: Record<string, string> = {};
    for (const seri of series) {
      seriIdToValue[seri._id.toString()] = seri.value;
    }

    const rows = datum.map((s) =>
      BackupService.toSeriDataBackupRow(s, seriIdToValue[s.seri.toString()])
    );
    rows.sort((r1, r2) => {
      const compareSeri = r1.seri.localeCompare(r2.seri);
      if (compareSeri === 0) {
        return r1.time.localeCompare(r2.time);
      }
      return compareSeri;
    });

    const csv = Papa.unparse(rows, {
      quotes: true,
    });

    // Create folder
    BackupService.createFolder(ENV.BACKUP_FOLDER_PATH, backup._id.toString());
    // Backup
    fs.writeFileSync(BackupService.toBackupFilePath(backup, uuid), csv, "utf8");

    const detail: IBackupDetail<IBackupDetailDataSuccess> = {
      type: EBackupDetailType.SUCCESS,
      data: {
        backupId: backup._id.toString(),
        count: rows.length,
        date: format(new Date(), EDateFormat.FULL_DATE),
        uuid: uuid,
      },
      date: Date.now(),
    };
    backup.status = EBackupStatus.SUCCESS;
    backup.details.push(JSON.stringify(detail));
    backup.updatedAt = new Date();
    if (auth) {
      backup.updatedBy = auth._id;
    }
    await backup.save();
    // Socket
    BackupService.pingDetailToSocket(backup._id.toString(), detail);
    BackupService.pingStatusToSocket(EBackupStatus.SUCCESS, backup);
  }

  async runBackupLogs(backup: IBackupReportDocument, auth?: ITokenPayload) {
    /**
     * Todo: Backup logs
     */
    backup;
    auth;
  }
}

export class BackupService {
  static _instance: BackupService | null = null;

  private _runnerManager: BackupRunnerManager;

  public static get instance() {
    return (BackupService._instance ??= new BackupService());
  }

  private get runnerManager() {
    return this._runnerManager;
  }

  constructor() {
    this._runnerManager = new BackupRunnerManager();

    const logger = LoggerService.instance;
    const folder = ENV.BACKUP_FOLDER_PATH;
    try {
      BackupService.createFolder(folder);
    } catch (error) {
      logger.error("Can not create backup folder: " + folder);
      throw error;
    }
  }

  static createFolder(folder: string, subFolder?: string): string {
    let target = path.join(folder);
    if (subFolder) {
      target = path.join(target, subFolder);
    }
    if (!fs.existsSync(target)) {
      fs.mkdirSync(target, { recursive: true });
    }
    return target;
  }

  static removeFolder(folder: string, subFolder?: string): string {
    let target = path.join(folder);
    if (subFolder) {
      target = path.join(target, subFolder);
    }
    if (fs.existsSync(target)) {
      fs.rmdirSync(target, { recursive: true });
    }
    return target;
  }

  static toBackupFilePath(backup: IBackupReportDocument, uuid: string) {
    const baseFolder = path.join(ENV.BACKUP_FOLDER_PATH, backup._id.toString());
    switch (backup.category) {
      case EBackupCategory.SERI:
        return path.join(baseFolder, "seri-backup-" + uuid + ".csv");
      case EBackupCategory.SERI_DATA:
        return path.join(baseFolder, "seri-data-backup-" + uuid + ".csv");
      case EBackupCategory.LOGS:
        return path.join(baseFolder, "logs-backup-" + uuid + ".csv");
    }
  }

  static toSeriBackupRow(seri: ISeriDocument): ISeriBackupRow {
    return {
      value: seri.value,
      phone: seri.phone,
      unit: seri.unit,
    };
  }

  static toSeriDataBackupRow(
    data: ISeriDocOrFlat,
    seri?: string
  ): ISeriDataBackupRow {
    return {
      seri: seri ?? data.seri.toString(),
      time: format(data.time, EDateFormat.FULL_DATE),
      longitude: data.longitude,
      latitude: data.latitude,
      mode: data.mode,
      draDose: data.draDose,
      draDoseRate: data.draDoseRate,
      neutron: data.neutron,
      actAlpha: data.actAlpha,
      actBeta: data.actBeta,
      actGamma: data.actGamma,
    };
  }

  async createBackup(
    data: IBackupReport,
    isRunNow: boolean,
    auth?: ITokenPayload
  ) {
    const groupId = `${data.date}_${data.category}_${Date.now()}`;
    const backups: IBackupReportDocument[] = [];

    const category = data.category;

    const detail: IBackupDetail<IBackupDetailDataCreated> = {
      type: EBackupDetailType.CREATED,
      data: {
        userId: auth?._id,
      },
      date: Date.now(),
    };
    const details: string[] = [JSON.stringify(detail)];

    if (category & EBackupCategory.SERI) {
      backups.push(
        new BackupReport({
          ...data,
          date: data.date.replace(/\//g, "-"),
          category: EBackupCategory.SERI,
          groupId: groupId,
          sessionId: ENV.SESSION_ID,
          createdBy: auth ? auth._id : null,
          details: details,
        })
      );
    }

    if (category & EBackupCategory.SERI_DATA) {
      backups.push(
        new BackupReport({
          ...data,
          date: data.date.replace(/\//g, "-"),
          category: EBackupCategory.SERI_DATA,
          groupId: groupId,
          sessionId: ENV.SESSION_ID,
          createdBy: auth ? auth._id : null,
          details: details,
        })
      );
    }

    if (category & EBackupCategory.LOGS) {
      backups.push(
        new BackupReport({
          ...data,
          date: data.date.replace(/\//g, "-"),
          category: EBackupCategory.LOGS,
          groupId: groupId,
          sessionId: ENV.SESSION_ID,
          createdBy: auth ? auth._id : null,
          details: details,
        })
      );
    }

    const saveds = await Promise.all(backups.map((b) => b.save()));

    // Socket
    saveds.forEach((s) => {
      BackupService.pingStatusToSocket(EBackupStatus.PENDING, s);
    });

    if (isRunNow || data.runDate.getTime() <= Date.now()) {
      saveds.forEach((s) => {
        this.runnerManager.addTask({
          backupId: s._id.toString(),
          auth: auth,
          time: s.updatedAt.getTime(),
        });
      });
    } else {
      saveds.forEach((backup) => {
        schedule.scheduleJob(backup.runDate, () => {
          this.runnerManager.addTask({
            backupId: backup._id.toString(),
            auth: auth,
            time: backup.updatedAt.getTime(),
          });
        });
      });
    }
    return saveds;
  }

  /**
   *
   * @param backupId
   * @param forceStatus If the forceStatus cover backup status => run
   * @param auth
   */
  async runBackup(backupId: string, auth?: ITokenPayload) {
    let backup: IBackupReportDocument | null = null;
    // set running
    backup = await BackupReport.findById(backupId);
    if (backup == null) {
      throw new ResourceNotFoundError({
        message: `No backup with id ${backupId} found`,
        errCode: EInternalErrorCode.NOT_FOUND,
      });
    }

    // Only run backup that are pending or canceled or error
    if (backup.status === EBackupStatus.RUNNING) {
      throw new AuthorizationError({
        message: `Backup is running or success`,
        errCode: EInternalErrorCode.BACKUP_ALREADY_RUNNING,
      });
    }
    if (backup.status === EBackupStatus.SUCCESS) {
      throw new AuthorizationError({
        message: `Backup is running or success`,
        errCode: EInternalErrorCode.BACKUP_IS_SUCCESS,
      });
    }

    this.runnerManager.addTask({
      backupId: backupId,
      auth: auth,
      time: backup.updatedAt.getTime(),
    });
  }

  async cancelBackup(backupId: string, auth?: ITokenPayload) {
    const backup = await BackupReport.findById(backupId);
    if (backup == null) {
      throw new ResourceNotFoundError({
        errCode: EInternalErrorCode.NOT_FOUND,
        message: `No backup with id ${backupId} found`,
      });
    }

    if (backup.status === EBackupStatus.CANCEL) {
      throw new AuthorizationError({
        errCode: EInternalErrorCode.BACKUP_ALREADY_CANCEL,
        message: "Backup already canceled",
      });
    }

    if (backup.status === EBackupStatus.RUNNING) {
      throw new AuthorizationError({
        errCode: EInternalErrorCode.BACKUP_IS_RUNNING,
        message: "Backup is running or success",
      });
    }

    if (backup.status === EBackupStatus.SUCCESS) {
      throw new AuthorizationError({
        errCode: EInternalErrorCode.BACKUP_IS_SUCCESS,
        message: "Backup is running or success",
      });
    }

    if (backup.status === EBackupStatus.ERROR) {
      throw new AuthorizationError({
        errCode: EInternalErrorCode.BACKUP_IS_ERROR,
        message: "Backup is error",
      });
    }

    backup.status = EBackupStatus.CANCEL;
    const detail: IBackupDetail<IBackupDetailDataCancel> = {
      type: EBackupDetailType.CANCEL,
      data: {
        reason: EBackupDetailReason.USER_CANCEL,
        userId: auth?._id,
      },
      date: Date.now(),
    };
    backup.details.push(JSON.stringify(detail));
    backup.updatedAt = new Date();
    if (auth) {
      backup.updatedBy = auth._id;
    }
    await backup.save();
    // Socket
    BackupService.pingDetailToSocket(backupId, detail);
    BackupService.pingStatusToSocket(EBackupStatus.CANCEL, backup);

    return backup;
  }

  async pendingBackup(backupId: string, auth?: ITokenPayload) {
    const backup = await BackupReport.findById(backupId);
    if (backup == null) {
      throw new ResourceNotFoundError({
        errCode: EInternalErrorCode.NOT_FOUND,
        message: `No backup with id ${backupId} found`,
      });
    }

    if (backup.status === EBackupStatus.PENDING) {
      throw new AuthorizationError({
        errCode: EInternalErrorCode.BACKUP_ALREADY_PENDING,
        message: "Backup is already pending",
      });
    }
    if (backup.status !== EBackupStatus.CANCEL) {
      throw new AuthorizationError({
        errCode: EInternalErrorCode.BACKUP_IS_NOT_CANCEL,
        message: "Backup is not canceled",
      });
    }

    backup.status = EBackupStatus.PENDING;
    const detail: IBackupDetail<IBackupDetailDataPending> = {
      type: EBackupDetailType.PENDING,
      data: {
        userId: auth?._id,
      },
      date: Date.now(),
    };
    backup.details.push(JSON.stringify(detail));
    backup.updatedAt = new Date();
    if (auth) {
      backup.updatedBy = auth._id;
    }
    await backup.save();
    // Socket
    BackupService.pingDetailToSocket(backupId, detail);
    BackupService.pingStatusToSocket(EBackupStatus.PENDING, backup, 1);

    if (backup.runDate.getTime() < Date.now()) {
      this.runBackup(backupId, auth);
    } else {
      schedule.scheduleJob(backup.runDate, () => {
        this.runnerManager.addTask({
          backupId: backup._id.toString(),
          auth: auth,
          time: backup.updatedAt.getTime(),
        });
      });
    }

    return backup;
  }

  async removeBackup(backupId: string, removeFile?: boolean) {
    const backup = await BackupReport.findById(backupId);
    if (backup == null) {
      throw new ResourceNotFoundError({
        errCode: EInternalErrorCode.NOT_FOUND,
        message: `No backup with id ${backupId} found`,
      });
    }

    if (backup.status === EBackupStatus.RUNNING) {
      throw new AuthorizationError({
        errCode: EInternalErrorCode.BACKUP_IS_RUNNING,
        message: "Backup is running",
      });
    }

    await backup.deleteOne();

    if (removeFile) {
      BackupService.removeFolder(ENV.BACKUP_FOLDER_PATH, backup._id.toString());
    }

    // Socket
    BackupService.pingStatusToSocket(EBackupStatus.PENDING, backup, -1);

    return backup;
  }

  /**
   * Socket
   * @param detail
   */
  public static pingDetailToSocket(backupId: string, detail: IBackupDetail) {
    SocketWorkerService.instance.send(ESocketEventServer.A_BACKUP_DETAIL, {
      backupId: backupId,
      detail: detail,
    });
  }

  /**
   * Socket
   * @param status
   * @param document
   */
  public static pingStatusToSocket(
    status: EBackupStatus,
    document: IBackupReportDocument,
    pending?: number // -1: removed, 1: revert pending
  ) {
    const exposed = BackupController.toBackupExposedSimple(document);
    if (pending != null) {
      if (pending === -1) {
        SocketWorkerService.instance.send(
          ESocketEventServer.A_BACKUP_REMOVED,
          exposed
        );
      }
      if (pending === 1) {
        SocketWorkerService.instance.send(
          ESocketEventServer.A_BACKUP_PENDING,
          exposed
        );
      }
      return;
    }
    switch (status) {
      case EBackupStatus.PENDING:
        SocketWorkerService.instance.send(
          ESocketEventServer.A_BACKUP_CREATED,
          exposed
        );
        break;
      case EBackupStatus.RUNNING:
        SocketWorkerService.instance.send(
          ESocketEventServer.A_BACKUP_RUNNING,
          exposed
        );
        break;
      case EBackupStatus.SUCCESS:
        SocketWorkerService.instance.send(
          ESocketEventServer.A_BACKUP_SUCCESS,
          exposed
        );
        break;
      case EBackupStatus.CANCEL:
        SocketWorkerService.instance.send(
          ESocketEventServer.A_BACKUP_CANCELED,
          exposed
        );
        break;
      case EBackupStatus.ERROR:
        SocketWorkerService.instance.send(
          ESocketEventServer.A_BACKUP_ERROR,
          exposed
        );
        break;
    }
  }

  /**
   * For master
   */
  async start() {
    const logger = LoggerService.instance;
    try {
      const backups = await BackupReport.find({
        status: {
          $in: [EBackupStatus.PENDING, EBackupStatus.RUNNING],
        },
      });

      for (const backup of backups) {
        try {
          switch (backup.status) {
            /**
             * This backup is waiting to run. Check the run date
             */
            case EBackupStatus.PENDING: {
              /**
               * Check out of run date
               */
              if (backup.runDate.getTime() < Date.now()) {
                // Cancel and set detail
                backup.status = EBackupStatus.CANCEL;
                backup.updatedAt = new Date();
                const detail: IBackupDetail<IBackupDetailDataCancel> = {
                  type: EBackupDetailType.CANCEL,
                  data: {
                    reason: EBackupDetailReason.OUT_OF_DATE,
                  },
                  date: Date.now(),
                };
                backup.details.push(JSON.stringify(detail));
                await backup.save();
              } else {
                schedule.scheduleJob(backup.runDate, () => {
                  this.runnerManager.addTask({
                    backupId: backup._id.toString(),
                    time: backup.updatedAt.getTime(),
                  });
                });
                logger.info(
                  `[BACKUP] Scheduled pending backup ${backup.date} (cat ${backup.category}) at ${backup.runDate.toISOString()}`
                );
              }
              break;
            }
            case EBackupStatus.RUNNING: {
              backup.status = EBackupStatus.CANCEL;
              backup.updatedAt = new Date();
              const detail: IBackupDetail<IBackupDetailDataCancel> = {
                type: EBackupDetailType.CANCEL,
                data: {
                  reason: EBackupDetailReason.OUT_OF_SESSION,
                },
                date: Date.now(),
              };
              backup.details.push(JSON.stringify(detail));
              await backup.save();
              break;
            }
          }
        } catch (error) {
          console.log(error);
          logger.error("Can not schedule a backup", serializeError(error));
        }
      }
    } catch (error) {
      logger.error("Can not schedule backups", serializeError(error));
    }

    // Always create for next 1 day backups
    setInterval(() => {
      this.scheduleForNextDays();
    }, 1 * 60 * 60 * 1000);
    this.scheduleForNextDays();
  }

  private async scheduleForNextDays(maxDay = 2) {
    try {
      const today = new Date().toISOString().split("T")[0];
      const backups = await BackupReport.find({
        date: {
          $gte: today,
        },
      });
      const daySet = new Set(backups.map((b) => b.date));
      const nextDates = this.getNextNDates(maxDay);

      const missingDates: string[] = [];
      for (const date of nextDates) {
        if (!daySet.has(date)) {
          missingDates.push(date);
        }
      }

      if (missingDates.length > 0) {
        for (const date of missingDates) {
          // Run date is 0h next day
          const runDate = new Date(date);
          runDate.setDate(runDate.getDate() + 1);
          await this.createBackup(
            {
              category: EBackupCategory.SERI | EBackupCategory.SERI_DATA,
              date: date,
              runDate,
            },
            false
          );
          LoggerService.instance.info(
            "[BACKUP] Auto create backup for day " + date
          );
        }
      }
    } catch (error) {
      LoggerService.instance.error(
        "An error occurred while schedule backup for future dates",
        error
      );
      console.log(error);
    }
  }

  private getNextNDates(n: number): string[] {
    const dates: string[] = [];
    const today = new Date();

    for (let i = 0; i < n; i++) {
      const futureDate = new Date(today);
      futureDate.setDate(today.getDate() + i);
      const formattedDate = futureDate.toISOString().split("T")[0];
      dates.push(formattedDate);
    }

    return dates;
  }

  // Services
  async getAll() {
    return BackupReport.find()
      .populate<{
        createdBy?: IUserDocument | null;
        updatedBy?: IUserDocument | null;
      }>("createdBy updatedBy")
      .exec();
  }

  async getById(id: string) {
    return BackupReport.findById(id)
      .populate<{
        createdBy?: IUserDocument | null;
        updatedBy?: IUserDocument | null;
      }>("createdBy updatedBy")
      .exec();
  }

  async getDetails(id: string) {
    const backup = await BackupReport.findById(id);
    if (backup == null) {
      throw new ResourceNotFoundError({
        errCode: EInternalErrorCode.NOT_FOUND,
        message: `No backup with id ${id} found`,
      });
    }
    return backup.details;
  }

  async getFileInfo(backupId: string, uuid: string) {
    const backup = await BackupReport.findById(backupId);
    if (backup == null) {
      throw new ResourceNotFoundError({
        message: `No backup with id ${backupId} found`,
        errCode: EInternalErrorCode.NOT_FOUND,
      });
    }

    let name: string = "";
    switch (backup.category) {
      case EBackupCategory.SERI: {
        name = "seri-list_" + backup.date + ".csv";
        break;
      }
      case EBackupCategory.SERI_DATA: {
        name = "seri-data-list_" + backup.date + ".csv";
        break;
      }
      case EBackupCategory.LOGS: {
        name = "logs-data_" + backup.date + ".csv";
        break;
      }
    }
    return {
      path: BackupService.toBackupFilePath(backup, uuid),
      name: name,
    };
  }
}
