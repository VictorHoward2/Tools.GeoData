import { NextFunction, Request, Response } from "express";
import { Controller } from "./controller";
import { activityLogServiceInstance } from "../services";
import { TActivityLogCategory, TActivityLogSeverity } from "../db/model";

const VALID_CATEGORIES = new Set<TActivityLogCategory>([
  "DATA",
  "SERI",
  "ACCOUNT",
  "BACKUP",
  "AUTH",
]);

const VALID_SEVERITIES = new Set<TActivityLogSeverity>([
  "INFO",
  "WARNING",
  "DANGER",
]);

export class ActivityLogController extends Controller {
  public async getActivityLogs(
    req: Request<
      {},
      {},
      {},
      {
        category?: string;
        severity?: string;
        action?: string;
        search?: string;
        from?: string;
        to?: string;
        skip?: string;
        limit?: string;
      }
    >,
    res: Response,
    next: NextFunction
  ) {
    try {
      const q = req.query;
      const category =
        q.category && VALID_CATEGORIES.has(q.category as TActivityLogCategory)
          ? (q.category as TActivityLogCategory)
          : undefined;
      const severity =
        q.severity && VALID_SEVERITIES.has(q.severity as TActivityLogSeverity)
          ? (q.severity as TActivityLogSeverity)
          : undefined;

      const from = q.from ? new Date(Number(q.from)) : undefined;
      const to = q.to ? new Date(Number(q.to)) : undefined;

      const result = await activityLogServiceInstance.list({
        category,
        severity,
        action: q.action || undefined,
        search: q.search || undefined,
        from: from && !Number.isNaN(from.getTime()) ? from : undefined,
        to: to && !Number.isNaN(to.getTime()) ? to : undefined,
        skip: q.skip ? Number(q.skip) : 0,
        limit: q.limit ? Number(q.limit) : 30,
      });

      return Controller.sendJsonData(res, result);
    } catch (error) {
      return next(error);
    }
  }
}

export const activityLogControllerInstance = new ActivityLogController();
