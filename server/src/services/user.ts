import { compareHash, generateToken, hashText, verifyToken } from "../utils";
import {
  AuthorizationError,
  EInternalErrorCode,
  EUserAccountRequestStatus,
  EUserRole,
  IAccountRequest,
  ITokenPayload,
  IUser,
  ResourceNotFoundError,
} from "../data";
import {
  AccountRequest,
  ISeriDocument,
  IUserDocument,
  User,
} from "../db/model";
import { ENV } from "../config";
import { JwtPayload } from "jsonwebtoken";
import mongoose from "mongoose";

export type IUserUpdatable = {
  [key in keyof Pick<
    IUser,
    "email" | "avatar" | "unit" | "phone" | "fullname" | "role"
  >]: IUser[key] | null | undefined;
} & {
  active: boolean | null | undefined;
  allowAllSeries: boolean | null | undefined;
  series: string[] | null | undefined;
};

export interface IAccountRequestQuery {
  skip?: number;
  limit?: number;
}

export interface IUserSearchQuery {
  skip?: number;
  limit?: number;
  fullname?: string;
  unit?: string;
  phone?: string;
  email?: string;
}

export class UserService {
  async login(username: string, password: string) {
    const user = await User.findOneByUsername(username);

    // Check username existed.
    if (user == null) {
      throw new ResourceNotFoundError({
        message: `No username "${username}" found.`,
        errCode: EInternalErrorCode.LOGIN_USERNAME_NOT_FOUND,
      });
    }

    // Check password
    if (!compareHash(password, user.password)) {
      throw new AuthorizationError({
        message: "Password incorrect.",
        errCode: EInternalErrorCode.LOGIN_PASSWORD_INCORRECT,
      });
    }

    // Check account active
    if (!user.active) {
      throw new AuthorizationError({
        message: "Account is inactive.",
        errCode: EInternalErrorCode.ACCOUNT_INACTIVE,
      });
    }

    const tokenPayLoad = {
      _id: user._id.toString(),
      role: user.role,
      validAt: user.validAt.getTime(),
    };

    const tokens = await this.getTokens(tokenPayLoad);
    return {
      ...tokens,
      user: user,
    };
  }

  async refreshToken(userId: string, token: string) {
    const jwtUser = verifyToken(token);
    if (!jwtUser || typeof jwtUser !== "object" || !jwtUser.iat) {
      throw new AuthorizationError({
        message: "Token invalid",
        errCode: EInternalErrorCode.TOKEN_INVALID,
      });
    }

    const jwtPayload = jwtUser as JwtPayload & { data: ITokenPayload };
    const payloadId = jwtPayload.data._id;

    // Make sure userId is same as in refresh token
    if (payloadId !== userId) {
      throw new AuthorizationError({
        message: "Token user not match.",
        errCode: EInternalErrorCode.TOKEN_INVALID,
      });
    }

    // Check user
    const user = await User.findById(payloadId);
    if (user == null) {
      throw new AuthorizationError({
        message: "Token user not found.",
        errCode: EInternalErrorCode.TOKEN_INVALID,
      });
    }

    // Check account active
    if (!user.active) {
      throw new AuthorizationError({
        message: "Token user is inactive.",
        errCode: EInternalErrorCode.TOKEN_INVALID,
      });
    }

    // Check user updated
    if (jwtUser.iat * 1000 < user.validAt.getTime()) {
      throw new AuthorizationError({
        message: "Token user out of validation time.",
        errCode: EInternalErrorCode.TOKEN_INVALID,
      });
    }

    const tokenPayLoad = {
      _id: user._id.toString(),
      role: user.role,
      validAt: user.validAt.getTime(),
    };
    return this.getTokens(tokenPayLoad);
  }

  private async getTokens(data: string | ITokenPayload) {
    let tokenPayload: ITokenPayload | null = null;

    if (typeof data === "string") {
      const user = await User.findById(data);
      if (user == null) {
        throw new AuthorizationError({
          message: "Token user not found.",
          errCode: EInternalErrorCode.TOKEN_INVALID,
        });
      }
      tokenPayload = {
        _id: user._id.toString(),
        role: user.role,
        validAt: user.validAt.getTime(),
      };
    } else {
      tokenPayload = data;
    }

    const accessToken = generateToken(
      tokenPayload,
      ENV.JWT_ACCESS_TOKEN_EXPIRED_IN
    );
    const refreshToken = generateToken(
      tokenPayload,
      ENV.JWT_REFRESH_TOKEN_EXPIRED_IN
    );
    return { accessToken, refreshToken };
  }

  public async adminRegister(data: IAccountRequest, auth: ITokenPayload) {
    const { username, email, phone } = data;
    const user = await User.findOneByUsername(username);
    if (user != null) {
      throw new AuthorizationError({
        message: `Username ${username} existed.`,
        errCode: EInternalErrorCode.REGISTER_USERNAME_EXISTED,
      });
    }

    if (phone != null) {
      const user = await User.findOneByPhone(phone);
      if (user != null) {
        throw new AuthorizationError({
          message: `Phone ${phone} existed.`,
          errCode: EInternalErrorCode.REGISTER_PHONE_EXISTED,
        });
      }
    }

    if (email != null) {
      const user = await User.findOneByEmail(email);
      if (user != null) {
        throw new AuthorizationError({
          message: `Email ${email} existed.`,
          errCode: EInternalErrorCode.REGISTER_EMAIL_EXISTED,
        });
      }
    }

    const newUser = new User({
      ...data,
      password: hashText(data.password),
      createdBy: auth._id ?? null,
    });
    return newUser.save();
  }

  public async guestRegister(data: IAccountRequest) {
    const { username, email, phone } = data;
    const user = await User.findOneByUsername(username);
    if (user != null) {
      throw new AuthorizationError({
        message: `Username ${username} existed.`,
        errCode: EInternalErrorCode.REGISTER_USERNAME_EXISTED,
      });
    }

    if (phone != null) {
      const user = await User.findOneByPhone(phone);
      if (user != null) {
        throw new AuthorizationError({
          message: `Phone ${phone} existed.`,
          errCode: EInternalErrorCode.REGISTER_PHONE_EXISTED,
        });
      }
    }

    if (email != null) {
      const user = await User.findOneByEmail(email);
      if (user != null) {
        throw new AuthorizationError({
          message: `Email ${email} existed.`,
          errCode: EInternalErrorCode.REGISTER_EMAIL_EXISTED,
        });
      }
    }

    const accountRequest = new AccountRequest({
      ...data,
      password: hashText(data.password),
    });
    return accountRequest.save();
  }

  public async updateInfo(
    id: string,
    data: IUserUpdatable,
    auth: ITokenPayload
  ) {
    const updateUser = await User.findById(id);
    if (updateUser == null) {
      throw new ResourceNotFoundError({
        message: `No user with id ${id} found`,
        errCode: EInternalErrorCode.NO_USER_ID_FOUND,
      });
    }
    const {
      avatar,
      email,
      fullname,
      phone,
      unit,
      role,
      active,
      allowAllSeries,
      series,
    } = data;

    if (phone !== undefined && phone !== updateUser.phone) {
      if (phone != null) {
        const user = await User.findOneByPhone(phone);
        if (user != null) {
          throw new AuthorizationError({
            message: `Phone ${phone} existed.`,
            errCode: EInternalErrorCode.REGISTER_PHONE_EXISTED,
          });
        }
        updateUser.phone = phone;
      } else {
        updateUser.phone = null;
      }
    }

    if (email !== undefined && email !== updateUser.email) {
      if (email != null) {
        const user = await User.findOneByEmail(email);
        if (user != null) {
          throw new AuthorizationError({
            message: `Email ${email} existed.`,
            errCode: EInternalErrorCode.REGISTER_EMAIL_EXISTED,
          });
        }
        updateUser.email = email;
      } else {
        updateUser.email = null;
      }
    }

    if (role != null) {
      if (
        auth.role !== EUserRole.ADMIN ||
        updateUser.role === EUserRole.ADMIN
      ) {
        throw new AuthorizationError({
          message: `No permission.`,
          errCode: EInternalErrorCode.NO_PERMISSION,
        });
      }
      updateUser.role = role;
    }

    if (active != null) {
      if (
        auth.role !== EUserRole.ADMIN ||
        updateUser.role === EUserRole.ADMIN
      ) {
        throw new AuthorizationError({
          message: `No permission.`,
          errCode: EInternalErrorCode.NO_PERMISSION,
        });
      }
      updateUser.active = active;
    }

    if (unit !== undefined) {
      updateUser.unit = unit;
    }

    if (avatar !== undefined) {
      updateUser.avatar = avatar;
    }

    if (fullname) {
      updateUser.fullname = fullname;
    }

    if (allowAllSeries != null) {
      if (
        auth.role !== EUserRole.ADMIN ||
        updateUser.role === EUserRole.ADMIN
      ) {
        throw new AuthorizationError({
          message: `No permission.`,
          errCode: EInternalErrorCode.NO_PERMISSION,
        });
      }
      updateUser.allowAllSeries = allowAllSeries;
    }

    if (series != null) {
      if (
        auth.role !== EUserRole.ADMIN ||
        updateUser.role === EUserRole.ADMIN
      ) {
        throw new AuthorizationError({
          message: `No permission.`,
          errCode: EInternalErrorCode.NO_PERMISSION,
        });
      }
      updateUser.series = series.map((s) => new mongoose.Types.ObjectId(s));
    }

    updateUser.updatedAt = new Date();
    updateUser.updatedBy = auth._id;

    return updateUser.save();
  }

  public async changePassword(
    userId: string,
    password: string,
    auth: ITokenPayload
  ) {
    const user = await User.findById(userId);
    if (user == null) {
      throw new ResourceNotFoundError({
        message: `No user with id ${userId} found`,
        errCode: EInternalErrorCode.NO_USER_ID_FOUND,
      });
    }
    user.password = hashText(password);
    user.validAt = new Date();
    user.updatedAt = new Date();
    user.updatedBy = auth._id;
    return user.save();
  }

  public async activeUser(
    userId: string,
    active: boolean,
    auth: ITokenPayload
  ) {
    const user = await User.findById(userId);
    if (user == null) {
      throw new ResourceNotFoundError({
        message: `No user with id ${userId} found`,
        errCode: EInternalErrorCode.NO_USER_ID_FOUND,
      });
    }

    user.active = active;
    user.validAt = new Date();
    user.updatedAt = new Date();
    user.updatedBy = auth._id;
    return user.save();
  }

  public async approveAccountRequest(requestId: string, auth: ITokenPayload) {
    const request = await AccountRequest.findById(requestId);
    if (request == null) {
      throw new ResourceNotFoundError({
        message: `No request with id ${requestId} found.`,
        errCode: EInternalErrorCode.NO_ACCOUNT_REQUEST_ID_FOUND,
      });
    }

    if (request.status !== EUserAccountRequestStatus.PENDING) {
      throw new AuthorizationError({
        message: `Already approved`,
        errCode: EInternalErrorCode.ACCOUNT_REQUEST_ALREADY_APPROVED,
      });
    }

    const { phone, email } = request;
    if (phone !== null) {
      const user = await User.findOneByPhone(phone);
      if (user != null) {
        throw new AuthorizationError({
          message: `Phone ${phone} existed.`,
          errCode: EInternalErrorCode.REGISTER_PHONE_EXISTED,
        });
      }
    }

    if (email !== null) {
      const user = await User.findOneByEmail(email);
      if (user != null) {
        throw new AuthorizationError({
          message: `Email ${email} existed.`,
          errCode: EInternalErrorCode.REGISTER_EMAIL_EXISTED,
        });
      }
    }

    // Preserve backward compatibility for pending requests created before signup hashing
    const hashedPassword = /^\$2[aby]\$\d{2}\$/.test(request.password)
      ? request.password
      : hashText(request.password);

    const user = new User({
      username: request.username,
      password: hashedPassword,
      avatar: request.avatar,
      email: request.email,
      phone: request.phone,
      fullname: request.fullname,
      role: request.role,
      unit: request.unit,
      updatedBy: auth._id,
    });

    request.status = EUserAccountRequestStatus.APPROVED;
    request.updatedAt = new Date();
    request.approvedAt = new Date();
    request.updatedBy = auth._id;
    request.approvedBy = auth._id;

    await user.save();
    // Remove pending request once approved (history is preserved in /manage-logs)
    await request.deleteOne();
    return {
      request,
      user,
    };
  }

  public async removeAccountRequest(requestId: string) {
    const request = await AccountRequest.findById(requestId);
    if (request == null) {
      throw new ResourceNotFoundError({
        message: `No request with id ${requestId} found.`,
        errCode: EInternalErrorCode.NO_ACCOUNT_REQUEST_ID_FOUND,
      });
    }
    return request.deleteOne();
  }

  public async getAccountRequestList(query: IAccountRequestQuery) {
    const { skip = 0, limit = 20 } = query;
    return AccountRequest.find({ status: EUserAccountRequestStatus.PENDING })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate<{ updatedBy: IUserDocument; approvedBy: IUserDocument }>(
        "updatedBy approvedBy"
      )
      .exec();
  }

  public async changeRole(
    userId: string,
    role: EUserRole,
    auth: ITokenPayload
  ) {
    const user = await User.findById(userId);
    if (user == null) {
      throw new ResourceNotFoundError({
        message: `No user with id ${userId} found`,
        errCode: EInternalErrorCode.NO_USER_ID_FOUND,
      });
    }
    user.role = role;
    user.updatedAt = new Date();
    user.updatedBy = auth._id;
    return user.save();
  }

  public async removeUser(userId: string) {
    const user = await User.findById(userId);
    if (user == null) {
      throw new ResourceNotFoundError({
        message: `No user with id ${userId} found`,
        errCode: EInternalErrorCode.NO_USER_ID_FOUND,
      });
    }
    return user.deleteOne();
  }

  async getAll() {
    return User.find();
  }

  async getById(id: string) {
    return User.findById(id);
  }

  async setSeries(userId: string, series: string[], auth: ITokenPayload) {
    const user = await User.findById(userId);
    if (user == null) {
      throw new ResourceNotFoundError({
        message: `No user with id ${userId} found`,
        errCode: EInternalErrorCode.NO_USER_ID_FOUND,
      });
    }

    user.series = series.map((seri) => new mongoose.Types.ObjectId(seri));
    user.updatedAt = new Date();
    user.updatedBy = auth._id;
    return user.save();
  }

  async getDetailById(id: string) {
    return User.findById(id).populate<{
      createdBy: IUserDocument;
      updatedBy: IUserDocument;
    }>(["createdBy", "updatedBy"]);
  }

  async searchUsers(query: IUserSearchQuery) {
    const { skip = 0, limit = 20, email, fullname, phone, unit } = query;
    const filterOr: mongoose.FilterQuery<IUser>[] = [];
    if (email) {
      filterOr.push({
        email: new RegExp(`^${email}`, "i"),
      });
    }
    if (fullname) {
      filterOr.push({
        fullname: new RegExp(`^${fullname}`, "i"),
      });
    }
    if (phone) {
      filterOr.push({
        phone: new RegExp(`^${phone}`, "i"),
      });
    }
    if (unit) {
      filterOr.push({
        unit: new RegExp(`^${unit}`, "i"),
      });
    }
    const dbQuery =
      filterOr.length > 0 ? User.find({ $or: filterOr }) : User.find();
    return dbQuery
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate<{
        createdBy: IUserDocument;
        updatedBy: IUserDocument;
      }>("createdBy updatedBy")
      .exec();
  }

  async getUserSeries(userId: string) {
    const user = await User.findById(userId)
      .populate<{
        series: ISeriDocument[];
      }>("series")
      .exec();

    if (user == null) {
      throw new ResourceNotFoundError({
        message: `No user with id ${userId} found`,
        errCode: EInternalErrorCode.NO_USER_ID_FOUND,
      });
    }

    if (user.populated("series")) {
      return user.series;
    }
    return [];
  }

  async hasSeriPermission(userId: string, seriId: string) {
    const user = await User.findById(userId);
    if (user == null) {
      throw new ResourceNotFoundError({
        message: `No user with id ${userId} found`,
        errCode: EInternalErrorCode.NO_USER_ID_FOUND,
      });
    }
    if (user.role === EUserRole.ADMIN || user.allowAllSeries) return true;
    const series = user.series.map((s) => s._id.toString());
    return series.includes(seriId);
  }
}

export const userServiceInstance = new UserService();
