import { HydratedDocument, Model, ObjectId, Schema, model } from "mongoose";
import { DB_COLLECTIONS, IDated } from "../../data";
import { ISeriData } from "../../data";

export interface ISeriDataSchema extends Omit<ISeriData, "seri">, IDated {
  seri: ObjectId;
}

export interface ISeriDataLatestSchema extends Omit<ISeriData, "seri"> {
  seri: ObjectId;
}

export interface ISeriDataMethods {}

export interface ISeriDataModel
  extends Model<ISeriDataSchema, {}, ISeriDataMethods> {}
export interface ISeriDataLatestModel
  extends Model<ISeriDataLatestSchema, {}, ISeriDataMethods> {}

export type ISeriDataDocument = HydratedDocument<
  ISeriDataSchema,
  ISeriDataMethods
>;
export type ISeriDataLatestDocument = HydratedDocument<
  ISeriDataLatestSchema,
  ISeriDataMethods
>;

export const SeriDataSchema = new Schema<
  ISeriDataSchema,
  ISeriDataModel,
  ISeriDataMethods
>({
  seri: {
    type: Schema.ObjectId,
  },

  time: {
    type: Date,
    required: true,
    index: "ascending",
    default: Date.now,
  },

  longitude: {
    type: Number,
    default: null,
  },
  latitude: {
    type: Number,
    default: null,
  },
  mode: {
    type: Number,
    default: null,
  },
  draDoseRate: {
    type: Number,
    default: null,
  },
  draDose: {
    type: Number,
    default: null,
  },
  neutron: {
    type: Number,
    default: null,
  },
  actAlpha: {
    type: Number,
    default: null,
  },
  actBeta: {
    type: Number,
    default: null,
  },
  actGamma: {
    type: Number,
    default: null,
  },

  // Timed
  createdAt: { type: Date, default: Date.now },
  createdBy: {
    type: Schema.ObjectId,
    default: null,
    ref: "User",
  },

  updatedAt: { type: Date, default: Date.now },
  updatedBy: {
    type: Schema.ObjectId,
    default: null,
    ref: "User",
  },
});

export const SeriDataLatestSchema = new Schema<
  ISeriDataLatestSchema,
  ISeriDataLatestModel,
  ISeriDataMethods
>({
  seri: {
    type: Schema.ObjectId,
    index: true,
  },

  time: {
    type: Date,
    required: true,
    index: "ascending",
    default: Date.now,
  },

  longitude: {
    type: Number,
    default: null,
  },
  latitude: {
    type: Number,
    default: null,
  },
  mode: {
    type: Number,
    default: null,
  },
  draDoseRate: {
    type: Number,
    default: null,
  },
  draDose: {
    type: Number,
    default: null,
  },
  neutron: {
    type: Number,
    default: null,
  },
  actAlpha: {
    type: Number,
    default: null,
  },
  actBeta: {
    type: Number,
    default: null,
  },
  actGamma: {
    type: Number,
    default: null,
  },
});

export const SeriData = model<ISeriDataSchema, ISeriDataModel>(
  "SeriData",
  SeriDataSchema,
  DB_COLLECTIONS.seriData
);

export const SeriDataLatest = model<ISeriDataLatestSchema, ISeriDataModel>(
  "SeriDataLatest",
  SeriDataLatestSchema,
  DB_COLLECTIONS.seriDataLatest
);

export default SeriData;
