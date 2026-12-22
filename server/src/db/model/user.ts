import mongoose, { Model, Schema, model, HydratedDocument } from "mongoose";
import {
  DB_COLLECTIONS,
  EUserRole,
  IActivated,
  IDated,
  IUser,
} from "../../data";

export interface IUserSchema extends Omit<IUser, "series">, IActivated, IDated {
  validAt: Date;
  series: mongoose.Types.ObjectId[];
  allowAllSeries: boolean;
}

export interface IUserMethods {}
export type IUserDocument = HydratedDocument<IUserSchema, IUserMethods>;

export interface IUserModel extends Model<IUserSchema, {}, IUserMethods> {
  findOneByUsername(username: string): Promise<IUserDocument | null>;
  findOneByEmail(email: string): Promise<IUserDocument | null>;
  findOneByPhone(phone: string): Promise<IUserDocument | null>;
}

const userSchema = new Schema<IUserSchema, IUserModel, IUserMethods>({
  // Personal
  username: {
    required: true,
    type: String,
    unique: true,
  },
  password: {
    required: true,
    type: String,
  },
  role: {
    required: true,
    type: Number,
    default: EUserRole.USER,
  },
  active: {
    type: Boolean,
    default: true,
  },

  unit: {
    type: String,
    default: null,
    index: true,
  },
  phone: {
    type: String,
    default: null,
    index: true,
  },
  email: {
    type: String,
    default: null,
    index: true,
  },

  fullname: {
    type: String,
    default: "",
    index: true,
  },

  avatar: {
    type: String,
    default: null,
  },

  series: {
    type: [Schema.ObjectId],
    default: [],
    index: true,
    ref: "Seri",
  },

  allowAllSeries: {
    type: Boolean,
    default: true,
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

  validAt: { type: Date, default: Date.now },
});

// Statics
userSchema.static("findOneByUsername", function (username: string) {
  return this.findOne({ username: username });
});
userSchema.static("findOneByEmail", function (email: string) {
  return this.findOne({ email: email });
});
userSchema.static("findOneByPhone", function (phone: string) {
  return this.findOne({ phone: phone });
});

export const User = model<IUserSchema, IUserModel>(
  "User",
  userSchema,
  DB_COLLECTIONS.user
);

export default User;
