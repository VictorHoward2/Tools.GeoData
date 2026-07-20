import { HydratedDocument, Model, Schema, model } from "mongoose";
import {
  DB_COLLECTIONS,
  EUserAccountRequestStatus,
  EUserRole,
  IDated,
} from "../../data";
import { IAccountRequest } from "../../data";

export interface IAccountRequestSchema extends IAccountRequest, IDated {
  approvedAt: Date | null;
  approvedBy: string | null;
  status: EUserAccountRequestStatus;
}

export interface IAccountRequestMethods {}
export type IAccountRequestDocument = HydratedDocument<
  IAccountRequestSchema,
  IAccountRequestMethods
>;

export interface IAccountRequestModel
  extends Model<IAccountRequestSchema, {}, IAccountRequestMethods> {}

const AccountRequestSchema = new Schema<
  IAccountRequestSchema,
  IAccountRequestModel,
  IAccountRequestMethods
>({
  username: {
    required: true,
    type: String,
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
  unit: {
    type: String,
    default: null,
  },
  phone: {
    type: String,
    default: null,
  },
  email: {
    type: String,
    default: null,
  },

  fullname: {
    type: String,
    default: "",
  },
  avatar: {
    type: String,
    default: null,
  },

  status: {
    type: Number,
    default: EUserAccountRequestStatus.PENDING,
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

  approvedAt: { type: Date, default: null },
  approvedBy: {
    type: Schema.ObjectId,
    default: null,
    ref: "User",
  },
});

export const AccountRequest = model<
  IAccountRequestSchema,
  IAccountRequestModel
>("AccountRequest", AccountRequestSchema, DB_COLLECTIONS.accountRequest);

export default AccountRequest;
