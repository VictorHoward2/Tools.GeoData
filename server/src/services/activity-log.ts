import { FilterQuery } from "mongoose";
import {
  ActivityLog,
  IActivityLogSchema,
  TActivityLogCategory,
  TActivityLogSeverity,
  User,
} from "../db/model";

export interface IRecordActivityLogInput {
  action: string;
  category: TActivityLogCategory;
  severity?: TActivityLogSeverity;
  actorId?: string | null;
  actorUsername?: string | null;
  actorFullname?: string | null;
  target?: string | null;
  summary: string;
  metadata?: Record<string, unknown> | null;
}

export interface IActivityLogQuery {
  category?: TActivityLogCategory;
  severity?: TActivityLogSeverity;
  action?: string;
  search?: string;
  from?: Date;
  to?: Date;
  skip?: number;
  limit?: number;
}

const FORBIDDEN_KEY_PATTERN = /password|token|secret|cookie|ip|authorization/i;

const sanitizeMetadata = (
  meta?: Record<string, unknown> | null
): Record<string, unknown> | null => {
  if (!meta || typeof meta !== "object") return null;
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (FORBIDDEN_KEY_PATTERN.test(k)) continue;
    cleaned[k] = v;
  }
  return Object.keys(cleaned).length > 0 ? cleaned : null;
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export class ActivityLogService {
  /**
   * Append-only, non-blocking activity logger. Never stores IP, passwords, or tokens.
   */
  public record(input: IRecordActivityLogInput): void {
    void this.writeSafe(input);
  }

  private async writeSafe(input: IRecordActivityLogInput): Promise<void> {
    try {
      let username = input.actorUsername ?? null;
      let fullname = input.actorFullname ?? null;

      if (input.actorId && !username) {
        const actor = await User.findById(input.actorId)
          .select("username fullname")
          .lean()
          .exec();
        if (actor) {
          username = actor.username;
          fullname = actor.fullname ?? null;
        }
      }

      await ActivityLog.create({
        action: input.action,
        category: input.category,
        severity: input.severity ?? "INFO",
        actorId: input.actorId ?? null,
        actorUsername: username || "system",
        actorFullname: fullname,
        target: input.target ?? null,
        summary: input.summary,
        metadata: sanitizeMetadata(input.metadata),
        createdAt: new Date(),
      });
    } catch (err) {
      console.error("[ACTIVITY_LOG_WRITE_ERR]", err);
    }
  }

  public async list(query: IActivityLogQuery) {
    const filter: FilterQuery<IActivityLogSchema> = {};

    if (query.category) filter.category = query.category;
    if (query.severity) filter.severity = query.severity;
    if (query.action) filter.action = query.action;

    if (query.from || query.to) {
      filter.createdAt = {};
      if (query.from) filter.createdAt.$gte = query.from;
      if (query.to) filter.createdAt.$lte = query.to;
    }

    if (query.search && query.search.trim().length > 0) {
      const rx = new RegExp(escapeRegex(query.search.trim()), "i");
      filter.$or = [
        { actorUsername: rx },
        { actorFullname: rx },
        { target: rx },
        { summary: rx },
        { action: rx },
      ];
    }

    const skip = Math.max(0, query.skip ?? 0);
    const limit = Math.min(100, Math.max(1, query.limit ?? 30));

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [items, totalFiltered, totalAll, todayCount, dangerCount] =
      await Promise.all([
        ActivityLog.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean()
          .exec(),
        ActivityLog.countDocuments(filter).exec(),
        ActivityLog.countDocuments({}).exec(),
        ActivityLog.countDocuments({ createdAt: { $gte: startOfToday } }).exec(),
        ActivityLog.countDocuments({ severity: "DANGER" }).exec(),
      ]);

    return {
      items: items.map((doc) => ({
        _id: doc._id.toString(),
        action: doc.action,
        category: doc.category,
        severity: doc.severity,
        actorId: doc.actorId,
        actorUsername: doc.actorUsername,
        actorFullname: doc.actorFullname,
        target: doc.target,
        summary: doc.summary,
        metadata: doc.metadata ?? null,
        createdAt: doc.createdAt.getTime(),
      })),
      totalFiltered,
      counts: {
        total: totalAll,
        today: todayCount,
        danger: dangerCount,
      },
    };
  }
}

export const activityLogServiceInstance = new ActivityLogService();
