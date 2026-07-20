import { Socket } from "socket.io";
import { AuthorizationError, EInternalErrorCode, EUserRole } from "../data";
import { verifyToken } from "../utils";

const validateToken = (socket: Socket) => {
  const authHeader = socket.handshake.auth.accessToken;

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
  socket.data ??= {};
  socket.data.authContext = {
    ...jwtUser.data,
    iat: jwtUser.iat,
    exp: jwtUser.exp,
  };
};

export const requireSocketAuth = (role: EUserRole | null = EUserRole.ALL) => {
  return (socket: Socket, next: (err?: any) => void) => {
    try {
      validateToken(socket);

      if (role != null) {
        const authContext = socket.data.authContext;
        if (authContext == null || !(authContext.role & role)) {
          return next(
            new AuthorizationError({
              message: "Access token is invalid.",
              errCode: EInternalErrorCode.TOKEN_INVALID,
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
