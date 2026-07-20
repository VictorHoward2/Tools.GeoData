import { EInternalErrorCode, InvalidDataError } from "./error";

export const toNotFoundError = (field: string): InvalidDataError => {
  return new InvalidDataError({
    message: `No ${field} found`,
    errCode: EInternalErrorCode.FIELD_NOT_FOUND,
    data: {
      target: field,
      reason: `no-${field}-found`,
    },
  });
};

export const toInvalidFormatError = (field: string): InvalidDataError => {
  return new InvalidDataError({
    message: `Invalid ${field} format`,
    errCode: EInternalErrorCode.INVALID_FORMAT,
    data: {
      target: field,
      reason: `invalid-${field}-format`,
    },
  });
};

export const throwErrorIfNotFound = (field: string, value: any): void => {
  if (value == null) throw toNotFoundError(field);
};

type IFnChecker = (value: any) => boolean;

export const throwErrorIfInvalidFormat = (
  field: string,
  value: any,
  ...checkers: IFnChecker[]
): void => {
  if (!checkers.every((checker) => checker(value))) {
    throw toInvalidFormatError(field);
  }
};
