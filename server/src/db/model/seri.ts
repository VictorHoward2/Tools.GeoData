import { HydratedDocument, Model, Schema, model } from "mongoose";
import { DB_COLLECTIONS, IActivated, IDated } from "../../data";
import { ISeri } from "../../data";

export interface ISeriSchema extends ISeri, IActivated, IDated {}

export interface ISeriMethods {}
export type ISeriDocument = HydratedDocument<ISeriSchema, ISeriMethods>;

export interface ISeriModel extends Model<ISeriSchema, {}, ISeriMethods> {
  findOneBySeri(seri: string): Promise<ISeriDocument | null>;
}

const seriSchema = new Schema<ISeriSchema, ISeriModel, ISeriMethods>({
  value: {
    type: String,
    required: true,
    unique: true,
  },

  unit: {
    type: String,
    default: null,
  },

  phone: {
    type: String,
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

seriSchema.static("findOneBySeri", function (seri: string) {
  return this.findOne({ value: seri });
});

export const Seri = model<ISeriSchema, ISeriModel>(
  "Seri",
  seriSchema,
  DB_COLLECTIONS.seri
);

export default Seri;
