import jwt, { JwtPayload } from "jsonwebtoken";
import { ENV } from "../config";

export const generateToken = (
  payload: string | object | Buffer,
  expiresIn: string | number
): string => {
  const token = jwt.sign(
    {
      data: payload,
    },
    ENV.JWT_PRIVATE_KEY,
    {
      expiresIn: expiresIn as jwt.SignOptions["expiresIn"],
      algorithm: "RS256",
    }
  );
  return token;
};

export const verifyToken = (
  token: string | null | undefined
): string | JwtPayload | null => {
  if (token == null) return null;
  let result: string | JwtPayload | null = null;
  try {
    result = jwt.verify(token, ENV.JWT_PRIVATE_KEY);
  } catch (error) {
    // Do nothing
  } finally {
    return result;
  }
};
