import { EUserRole } from "./constant";

export interface ITokenPayload {
  _id: string;
  role: EUserRole;
  validAt: number;
}
