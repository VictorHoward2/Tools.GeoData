import { get, isNumber } from "lodash";

export type IDataRow = {
  [key: string]: any;
};

export enum EFilterDataType {
  NUMBER = 0,
  STRING = 1,
  /**
   * YYYY/MM/DD
   */
  FULL_DATE = 2,
  DAY = 3,
  HOUR = 4,

  CATEGORY = 5,
}

export enum EFilterOperator {
  EMPTY = 0,
  OR = 1,
  AND = 2,

  /**
   * Number
   */
  NUM_SMALLER = 100,
  NUM_SMALLER_OR_EQUAL = 101,
  NUM_EQUAL = 102,
  NUM_NOT_EQUAL = 103,
  NUM_LARGER_OR_EQUAL = 104,
  NUM_LARGER = 105,
  NUM_IN_RANGE = 106,
  NUM_NOT_IN_RANGE = 107,

  /**
   * String
   */
  STR_EQUAL = 200,
  STR_NOT_EQUAL = 201,
  STR_CONTAINS = 202,
  STR_NOT_CONTAINS = 203,
  STR_STARTS_WITH = 204,
  STR_NOT_STARTS_WITH = 205,
  STR_ENDS_WITH = 206,
  STR_NOT_ENDS_WITH = 207,

  /**
   * Date
   */
  DATE_IS = 300,
  DATE_NOT_IS = 301,
  DATE_BEFORE = 302,
  DATE_BEFORE_OR_IS = 303,
  DATE_IN_DURATION = 304,
  DATE_NOT_IN_DURATION = 305,
  DATE_AFTER_OR_IS = 306,
  DATE_AFTER = 307,

  /**
   * Category
   */
  CATE_IS = 400,
  CATE_NOT_IS = 401,
  CATE_IN = 402,
  CATE_NOT_IN = 403,
}

export const TableFilterDateTypeToOperations: Record<
  EFilterDataType,
  EFilterOperator[]
> = {
  [EFilterDataType.NUMBER]: Object.values(EFilterOperator).filter(
    (v) => typeof v === "number" && v >= 100 && v < 200
  ) as EFilterOperator[],
  [EFilterDataType.STRING]: Object.values(EFilterOperator).filter(
    (v) => typeof v === "number" && v >= 200 && v < 300
  ) as EFilterOperator[],
  [EFilterDataType.CATEGORY]: Object.values(EFilterOperator).filter(
    (v) => typeof v === "number" && v >= 400 && v < 500
  ) as EFilterOperator[],
  [EFilterDataType.FULL_DATE]: Object.values(EFilterOperator).filter(
    (v) => typeof v === "number" && v >= 300 && v < 400
  ) as EFilterOperator[],
  [EFilterDataType.DAY]: Object.values(EFilterOperator).filter(
    (v) => typeof v === "number" && v >= 300 && v < 400
  ) as EFilterOperator[],
  [EFilterDataType.HOUR]: Object.values(EFilterOperator).filter(
    (v) => typeof v === "number" && v >= 300 && v < 400
  ) as EFilterOperator[],
} as const;

/**
 * Define root condition definitions
 */
export interface IFilterConditionDef<Data extends IDataRow> {
  key: number;
  disabled: boolean;
  operator?: EFilterOperator;
  conditions?: IFilterConditionDef<Data>[];
  prop?: keyof Data | EFilterOperator.AND | EFilterOperator.OR | string;
  value1?: unknown;
  value2?: unknown;
}

/**
 * Define condition executors
 */
export const getDataFieldValue = <Data extends IDataRow>(
  data: Data,
  prop: keyof Data
): unknown => {
  return data[prop];
};

const isTrustNumber = (value: any): value is number => {
  return isNumber(value) && !isNaN(value);
};

const isTrustString = (value: any): value is string => {
  return typeof value === "string";
};

const toDate = (value: any, strict = false) => {
  const d = new Date(value);
  if (!isNaN(d.getTime())) {
    // Reset into 00:00:00
    if (!strict) {
      d.setHours(0);
      d.setSeconds(0);
      d.setMinutes(0);
      d.setMilliseconds(0);
    }
    return d;
  }
  return null;
};

const isArray = (value: any): value is Array<unknown> => {
  return Array.isArray(value);
};

export type FFilterExecutor = <Data extends IDataRow>(
  data: Data,
  condition: IFilterConditionDef<Data>
) => boolean;
export const exeFilterRow: FFilterExecutor = <Data extends IDataRow>(
  data: Data,
  condition: IFilterConditionDef<Data>
): boolean => {
  const { prop, operator, value1, value2, disabled } = condition;

  if (disabled || prop == null) {
    return true;
  }

  switch (prop) {
    case EFilterOperator.OR: {
      if (!condition.conditions || condition.conditions.length === 0) {
        return true;
      }
      return condition.conditions.some((con) => exeFilterRow(data, con));
    }
    case EFilterOperator.AND: {
      if (!condition.conditions || condition.conditions.length === 0) {
        return true;
      }
      return condition.conditions.every((con) => exeFilterRow(data, con));
    }
  }

  if (operator == null) return true;

  const value = get(data, prop, null);
  switch (operator) {
    case EFilterOperator.NUM_SMALLER: {
      if (isTrustNumber(value) && isTrustNumber(value1)) {
        return value < value1;
      }
      return true;
    }
    case EFilterOperator.NUM_SMALLER_OR_EQUAL: {
      if (isTrustNumber(value) && isTrustNumber(value1)) {
        return value <= value1;
      }
      return true;
    }
    case EFilterOperator.NUM_EQUAL: {
      if (isTrustNumber(value) && isTrustNumber(value1)) {
        return value === value1;
      }
      return true;
    }
    case EFilterOperator.NUM_NOT_EQUAL: {
      if (isTrustNumber(value) && isTrustNumber(value1)) {
        return value !== value1;
      }
      return true;
    }
    case EFilterOperator.NUM_LARGER_OR_EQUAL: {
      if (isTrustNumber(value) && isTrustNumber(value1)) {
        return value >= value1;
      }
      return true;
    }
    case EFilterOperator.NUM_LARGER: {
      if (isTrustNumber(value) && isTrustNumber(value1)) {
        return value > value1;
      }
      return true;
    }
    case EFilterOperator.NUM_IN_RANGE: {
      if (
        isTrustNumber(value) &&
        isTrustNumber(value1) &&
        isTrustNumber(value2)
      ) {
        return value > value1 && value < value2;
      }
      return true;
    }
    case EFilterOperator.NUM_NOT_IN_RANGE: {
      if (
        isTrustNumber(value) &&
        isTrustNumber(value1) &&
        isTrustNumber(value2)
      ) {
        return value <= value1 && value >= value2;
      }
      return true;
    }
    case EFilterOperator.STR_EQUAL: {
      if (isTrustString(value1)) {
        return value === value1;
      }
      return true;
    }
    case EFilterOperator.STR_NOT_EQUAL: {
      if (isTrustString(value1)) {
        return value !== value1;
      }
      return true;
    }
    case EFilterOperator.STR_CONTAINS: {
      if (isTrustString(value) && isTrustString(value1)) {
        return value.includes(value1);
      }
      return true;
    }
    case EFilterOperator.STR_NOT_CONTAINS: {
      if (isTrustString(value) && isTrustString(value1)) {
        return !value.includes(value1);
      }
      return true;
    }
    case EFilterOperator.STR_STARTS_WITH: {
      if (isTrustString(value) && isTrustString(value1)) {
        return value.startsWith(value1);
      }
      return true;
    }
    case EFilterOperator.STR_NOT_STARTS_WITH: {
      if (isTrustString(value) && isTrustString(value1)) {
        return !value.startsWith(value1);
      }
      return true;
    }
    case EFilterOperator.STR_ENDS_WITH: {
      if (isTrustString(value) && isTrustString(value1)) {
        return value.endsWith(value1);
      }
      return true;
    }
    case EFilterOperator.STR_NOT_ENDS_WITH: {
      if (isTrustString(value) && isTrustString(value1)) {
        return !value.endsWith(value1);
      }
      return true;
    }
    case EFilterOperator.DATE_IS: {
      const dValue = toDate(value);
      const dValue1 = toDate(value1);
      if (dValue != null && dValue1 != null) {
        return dValue.getTime() === dValue1.getTime();
      }
      return true;
    }
    case EFilterOperator.DATE_NOT_IS: {
      const dValue = toDate(value);
      const dValue1 = toDate(value1);
      if (dValue != null && dValue1 != null) {
        return dValue.getTime() !== dValue1.getTime();
      }
      return true;
    }
    case EFilterOperator.DATE_BEFORE: {
      const dValue = toDate(value);
      const dValue1 = toDate(value1);
      if (dValue != null && dValue1 != null) {
        return dValue.getTime() < dValue1.getTime();
      }
      return true;
    }
    case EFilterOperator.DATE_BEFORE_OR_IS: {
      const dValue = toDate(value);
      const dValue1 = toDate(value1);
      if (dValue != null && dValue1 != null) {
        return dValue.getTime() <= dValue1.getTime();
      }
      return true;
    }
    case EFilterOperator.DATE_IN_DURATION: {
      const dValue = toDate(value);
      const dValue1 = toDate(value1);
      const dValue2 = toDate(value2);
      if (dValue != null && dValue1 != null && dValue2 != null) {
        return (
          dValue.getTime() >= dValue1.getTime() &&
          dValue.getTime() <= dValue2.getTime()
        );
      }
      return true;
    }
    case EFilterOperator.DATE_NOT_IN_DURATION: {
      const dValue = toDate(value);
      const dValue1 = toDate(value1);
      const dValue2 = toDate(value2);
      if (dValue != null && dValue1 != null && dValue2 != null) {
        return (
          dValue.getTime() < dValue1.getTime() ||
          dValue.getTime() > dValue2.getTime()
        );
      }
      return true;
    }
    case EFilterOperator.DATE_AFTER_OR_IS: {
      const dValue = toDate(value);
      const dValue1 = toDate(value1);
      if (dValue != null && dValue1 != null) {
        return dValue.getTime() >= dValue1.getTime();
      }
      return true;
    }
    case EFilterOperator.DATE_AFTER: {
      const dValue = toDate(value);
      const dValue1 = toDate(value1);
      if (dValue != null && dValue1 != null) {
        return dValue.getTime() > dValue1.getTime();
      }
      return true;
    }
    case EFilterOperator.CATE_IS: {
      if (value != null && value1 != null) {
        return value === value1;
      }
      return true;
    }
    case EFilterOperator.CATE_NOT_IS: {
      if (value != null && value1 != null) {
        return value !== value1;
      }
      return true;
    }
    case EFilterOperator.CATE_IN: {
      if (value != null && isArray(value1)) {
        return value1.includes(value);
      }
      return true;
    }
    case EFilterOperator.CATE_NOT_IN: {
      if (value != null && isArray(value1)) {
        return !value1.includes(value);
      }
      return true;
    }
    case EFilterOperator.EMPTY:
    case EFilterOperator.OR:
    case EFilterOperator.AND:
      return true;
  }
  return false;
};

export const isMultipleInputFields = (operator?: EFilterOperator): boolean => {
  switch (operator) {
    case EFilterOperator.NUM_IN_RANGE:
    case EFilterOperator.NUM_NOT_IN_RANGE:
    case EFilterOperator.DATE_IN_DURATION:
    case EFilterOperator.DATE_NOT_IN_DURATION:
      return true;
  }
  return false;
};

export const isMultipleSelectFields = (operator?: EFilterOperator): boolean => {
  switch (operator) {
    case EFilterOperator.CATE_IN:
    case EFilterOperator.CATE_NOT_IN:
      return true;
  }
  return false;
};
