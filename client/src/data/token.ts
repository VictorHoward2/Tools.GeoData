import jwtDecode, { JwtPayload } from "jwt-decode";
import { ITokenPayload } from "../api/data";

export const isTokenExpired = (token: string): boolean => {
  try {
    const decoded: JwtPayload = jwtDecode(token);

    if (!decoded || typeof decoded !== "object" || !decoded.exp) {
      return true;
    }

    const currentTime = Math.floor(Date.now() / 1000);
    return decoded.exp < currentTime;
  } catch (error) {
    return true;
  }
};

export const getExpFromToken = (token: string): number | null => {
  try {
    const decoded: JwtPayload = jwtDecode(token);

    if (!decoded || typeof decoded !== "object" || !decoded.exp) {
      return decoded.exp ?? null;
    }
    return null;
  } catch (error) {
    return null;
  }
};

export const getDataFromToken = (
  token: string
): (JwtPayload & { data: ITokenPayload }) | null => {
  try {
    const decoded: JwtPayload = jwtDecode(token);

    if (decoded && typeof decoded === "object" && decoded.exp) {
      return decoded as JwtPayload & { data: ITokenPayload };
    }
    return null;
  } catch (error) {
    return null;
  }
};
