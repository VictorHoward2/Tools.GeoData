import bcrypt from "bcrypt";
import { ENV } from "../config";

export const hashText = (text: string): string => {
  return bcrypt.hashSync(text, ENV.BCRYPT_SALT_ROUNDS);
};

export const compareHash = (
  plainText: string,
  encryptedText: string
): boolean | null => {
  let result: boolean | null = null;
  try {
    result = bcrypt.compareSync(plainText, encryptedText);
  } finally {
    return result;
  }
};
