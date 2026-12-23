import { HydratedDocument, Model, Schema, model } from "mongoose";
import { DB_COLLECTIONS } from "../../data";

export type TActivityLogCategory =
  | "DATA"
  | "SERI"
  | "ACCOUNT"
  | "BACKUP"
  | "AUTH";

export type TActivityLogSeverity = "INFO" | "WARNING" | "DANGER";

export interface IActivityLogSchema {
  action: string;
  category: TActivityLogCategory;
  severity: TActivityLogSeverity;
  actorId: string | null;
  actorUsername: string;
  actorFullname: string | null;
  target: string | null;
  summary: string;
  metadata?: Record<string, unknown> | null;
  createdAt: Date;
}

export interface IActivityLogMethods {}
export type IActivityLogDocument = HydratedDocument<
  IActivityLogSchema,
  IActivityLogMethods
>;
export interface IActivityLogModel
  extends Model<IActivityLogSchema, {}, IActivityLogMethods> {}

const activityLogSchema = new Schema<
  IActivityLogSchema,
  IActivityLogModel,
  IActivityLogMethods
>({
  action: { type: String, required: true, index: true },
  category: { type: String, required: true, index: true },
  severity: { type: String, required: true, default: "INFO", index: true },
  actorId: { type: String, default: null, index: true },
  actorUsername: { type: String, required: true },
  actorFullname: { type: String, default: null },
  target: { type: String, default: null, index: true },
  summary: { type: String, required: true },
  metadata: { type: Schema.Types.Mixed, default: null },
  createdAt: { type: Date, default: Date.now, index: -1 },
});

activityLogSchema.index({ createdAt: -1, category: 1 });

export const ActivityLog = model<IActivityLogSchema, IActivityLogModel>(
  "ActivityLog",
  activityLogSchema,
  DB_COLLECTIONS.activityLog
);

export default ActivityLog;
