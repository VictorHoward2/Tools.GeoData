import { NextFunction, Request, Response } from "express";
import { AuthorizationError, EInternalErrorCode, EUserRole } from "../data";
import { verifyToken } from "../utils";
import rateLimit from "express-rate-limit";

const validateToken = (req: Request) => {
  const authHeader = req.headers.authorization;

  // Check if Authorization header exists
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AuthorizationError({
      message: "Access token is missing.",
      errCode: EInternalErrorCode.TOKEN_MISSING,
    });
  }

  const token = authHeader.split(" ")[1]; // Extract the token from "Bearer <token>"

  const jwtUser = verifyToken(token);
  if (!jwtUser || typeof jwtUser !== "object") {
    throw new AuthorizationError({
      message: "Access token is invalid.",
      errCode: EInternalErrorCode.TOKEN_INVALID,
    });
  }

  //   Update context
  req.authContext = {
    ...jwtUser.data,
    iat: jwtUser.iat,
    exp: jwtUser.exp,
  };
};

export const requireAuth = (role: EUserRole | null = EUserRole.ALL) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      validateToken(req);

      if (role != null) {
        const authContextRole = req.authContext?.role;
        if (authContextRole == null || !(authContextRole & role)) {
          return next(
            new AuthorizationError({
              message: "No permission",
              errCode: EInternalErrorCode.NO_PERMISSION,
            })
          );
        }
      }
    } catch (error) {
      return next(error);
    }
    return next();
  };
};

export const requireAuthOrNot = (role: EUserRole | null = EUserRole.ALL) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (req.headers.authorization != null) {
        validateToken(req);

        if (role != null) {
          const authContextRole = req.authContext?.role;
          if (authContextRole == null || !(authContextRole & role)) {
            return next(
              new AuthorizationError({
                message: "No permission",
                errCode: EInternalErrorCode.NO_PERMISSION,
              })
            );
          }
        }
      } else {
        return next();
      }
    } catch (error) {
      return next(error);
    }
    return next();
  };
};

export const limit = (max = 5, ms = 1000) => {
  return rateLimit({
    windowMs: ms,
    max: max,
    message: "Too many requests.",
    standardHeaders: true,
    legacyHeaders: false,
  });
};
