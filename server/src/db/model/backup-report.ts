import { HydratedDocument, Model, Schema, model } from "mongoose";
import { DB_COLLECTIONS, EBackupStatus, IDated } from "../../data";
import { IBackupReport } from "../../data";

export interface IBackupReportSchema extends IBackupReport, IDated {
  groupId: string;
  sessionId: string; // Session id of service
  details: string[];
  status: EBackupStatus;
}

export interface IBackupReportMethods {}
export type IBackupReportDocument = HydratedDocument<
  IBackupReportSchema,
  IBackupReportMethods
>;

export interface IBackupReportModel
  extends Model<IBackupReportSchema, {}, IBackupReportMethods> {}

const BackupReportSchema = new Schema<
  IBackupReportSchema,
  IBackupReportModel,
  IBackupReportMethods
>({
  sessionId: {
    type: String,
    required: true,
  },

  category: {
    type: Number,
    required: true,
  },

  groupId: {
    type: String,
    required: true,
    index: true,
  },

  date: {
    type: String,
    required: true,
    index: true,
  },

  runDate: {
    type: Date,
    default: Date.now(),
  },

  status: {
    type: Number,
    default: EBackupStatus.PENDING,
    index: true,
  },

  details: {
    type: [String],
    default: [],
  },

  // Timed
  createdAt: { type: Date, default: Date.now },
  createdBy: {
    type: Schema.ObjectId,
    default: null,
    ref: "User",
  },

  updatedAt: {
    type: Date,
    default: Date.now,
  },
  updatedBy: {
    type: Schema.ObjectId,
    default: null,
    ref: "User",
  },
});

export const BackupReport = model<IBackupReportSchema, IBackupReportModel>(
  "BackupReport",
  BackupReportSchema,
  DB_COLLECTIONS.backupReport
);

export default BackupReport;
