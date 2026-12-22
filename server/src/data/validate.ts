import mongoose from "mongoose";
import { EDateFormat, EUserRole, REGEX } from "./constant";
import { EInternalErrorCode, InvalidDataError } from "./error";
import { isMatch } from "date-fns";

/**
 * Validates a username based on specific criteria.
 *
 * Criteria:
 * - Must be 3-20 characters long.
 * - Can contain alphanumeric characters, dots (.), and underscores (_).
 * - Cannot start or end with a dot or underscore.
 * - Cannot contain consecutive dots or underscores.
 *
 * @param username - The username to validate.
 * @returns `true` if the username is valid, otherwise `false`.
 */
export const isValidUserName = (username: string): boolean => {
  // Check for valid characters and length
  if (!REGEX.USERNAME_REGEX.test(username)) {
    return false;
  }

  // Ensure it does not start or end with a dot or underscore
  if (
    username.startsWith(".") ||
    username.startsWith("_") ||
    username.endsWith(".") ||
    username.endsWith("_")
  ) {
    return false;
  }

  return true;
};

/**
 * Validates a password based on specific criteria.
 *
 * Criteria:
 * - Must be 8-32 characters long.
 * - Must include at least one lowercase letter.
 * - Must include at least one uppercase letter.
 * - Must include at least one numeric digit.
 * - Must include at least one special character (!@#$%^&*).
 *
 * @param password - The password to validate.
 * @returns `true` if the password is valid, otherwise `false`.
 */
export const isValidPassword = (password: string): boolean => {
  // Check for valid length and required character types
  if (!REGEX.PASSWORD_REGEX.test(password)) {
    return false;
  }

  return true;
};

export const isValidEmail = (email: string): boolean => {
  if (!REGEX.EMAIL_REGEX.test(email)) {
    return false;
  }

  return true;
};

export const isValidPhone = (phone: string): boolean => {
  if (!REGEX.PHONE_REGEX.test(phone)) {
    return false;
  }

  return true;
};

export type FValidateChecker = (value: any) => boolean;
export const trueChecker = () => true;

export const toNumber = (
  value: any,
  checker: FValidateChecker = trueChecker,
  initValue: number | null = null
) => {
  if (typeof value === "number" && !Number.isNaN(value) && checker(value)) {
    return value;
  }
  const parsed = +value;
  if (!Number.isNaN(parsed) && checker(parsed)) {
    return parsed;
  }
  return initValue;
};

export const validate = <T>(value: T | null, message = ""): T => {
  if (value == null) {
    throw new InvalidDataError({
      message: message,
      errCode: EInternalErrorCode.INVALID_FORMAT,
    });
  }
  return value;
};

export const assertNumber = (
  value: any,
  message = "",
  checker: FValidateChecker = trueChecker
): number => {
  const parsed = toNumber(value, checker);
  return validate(parsed, message);
};

export const assertNumberOrNull = (
  value: any,
  message = "",
  checker: FValidateChecker = trueChecker
): number | null => {
  const parsed = toNumber(value, checker);
  return parsed == null ? parsed : validate(parsed, message);
};

export const assertString = (
  value: any,
  message = "",
  checker: FValidateChecker = trueChecker
): string => {
  if (typeof value !== "string" || !value || !checker(value)) {
    throw new InvalidDataError({
      message: message,
      errCode: EInternalErrorCode.INVALID_FORMAT,
    });
  }
  return value;
};

export const assertStringOrNull = (
  value: any,
  message = "",
  checker: FValidateChecker = trueChecker
): string | null => {
  if (value == null) return null;

  if (typeof value !== "string" || !checker(value)) {
    throw new InvalidDataError({
      message: message,
      errCode: EInternalErrorCode.INVALID_FORMAT,
    });
  }
  return value;
};

export const assertPassword = (value: any, message = "") => {
  return assertString(value, message, isValidPassword);
};

export const assertUsername = (value: any, message = "") => {
  return assertString(value, message, isValidUserName);
};

export const assertRole = (value: any, message = ""): EUserRole => {
  const parsed = toNumber(
    value,
    (val) => val === EUserRole.ADMIN || val === EUserRole.USER
  );
  return validate(parsed, message);
};

export const assertArrayObjectId = (value: any, message = ""): string[] => {
  if (!Array.isArray(value)) {
    return validate<string[]>(null, message);
  }
  if (!value.every((v) => mongoose.Types.ObjectId.isValid(v))) {
    return validate<string[]>(null, message);
  }
  return value as string[];
};

export const assertObjectId = (value: any, message = ""): string => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return validate<string>(null, message);
  }
  return value as string;
};

export const assertYearMonthDayString = (value: any, message = ""): string => {
  return assertString(
    value,
    message,
    (v) => typeof v === "string" && isMatch(v, EDateFormat.YEAR_MONTH_DAY)
  );
};

export const assertDayMonthYearString = (value: any, message = ""): string => {
  return assertString(
    value,
    message,
    (v) => typeof v === "string" && isMatch(v, EDateFormat.DAY_MONTH_YEAR)
  );
};

export const assertHHMMSSString = (value: any, message = ""): string => {
  return assertString(
    value,
    message,
    (v) => typeof v === "string" && isMatch(v, EDateFormat.HOUR_MINUTE_SECOND)
  );
};

export const assertFullDateString = (value: any, message = ""): string => {
  return assertString(
    value,
    message,
    (v) => typeof v === "string" && isMatch(v, EDateFormat.FULL_DATE)
  );
};

export const assertObject = <T>(value: any, message = ""): T => {
  const parsed = value != null && typeof value === "object" ? value : null;
  return validate<T>(parsed, message);
};

export const assertSeriValue = (value: any, message = ""): string => {
  return assertString(value, message, (value) => {
    return typeof value === "string" && value.length >= 5 && value.length <= 20;
  });
};

export const assertLongitude = (value: any, message = "") => {
  return assertNumber(value, message, (value) => {
    return (
      typeof value === "number" && !isNaN(value) && value >= -180 && value <= 180
    );
  });
};

export const assertLatitude = (value: any, message = "") => {
  return assertNumber(value, message, (value) => {
    return (
      typeof value === "number" && !isNaN(value) && value >= -90 && value <= 90
    );
  });
};

export const assertEmail = (value: any, message = "") => {
  return assertString(value, message, isValidEmail);
};

export const assertPhone = (value: any, message = "") => {
  return assertString(value, message, isValidPhone);
};
