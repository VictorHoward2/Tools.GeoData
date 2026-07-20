import {
  Box,
  Button,
  Checkbox,
  IconButton,
  MenuItem,
  Select,
  Stack,
} from "@mui/material";
import {
  EFilterDataType,
  EFilterOperator,
  IDataRow,
  IFilterConditionDef,
  TableFilterDateTypeToOperations,
} from "../../../data/table-filter";
import { ITableFilterColumnDef } from "./TableFilterContainer";
import { ClearOutlined } from "@mui/icons-material";
import { useMemo } from "react";
import TableFilterRowNumber from "./TableFilterRowNumber";
import TableFilterRowText from "./TableFilterRowText";
import { useTranslation } from "react-i18next";
import TableFilterRowDate from "./TableFilterRowDate";
import TableFilterRowCategory from "./TableFilterRowCategory";

let FINAL_KEY = 1;

interface ITableFilterRowProps<Data extends IDataRow> {
  condition: IFilterConditionDef<Data>;
  onChange: (condition: IFilterConditionDef<Data> | null) => void;
  columns: ITableFilterColumnDef<Data>[];
  parentDisabled: boolean;
  isParentDisabled: boolean;
}
export default function TableFilterRow<Data extends IDataRow>({
  condition,
  columns,
  onChange,
  parentDisabled,
  isParentDisabled,
}: ITableFilterRowProps<Data>) {
  const { t } = useTranslation();
  const onEnabledChanged = () => {
    condition.disabled = !condition.disabled;
    onChange({ ...condition });
  };

  const onRemoved = () => {
    onChange(null);
  };

  const onConditionFieldChanged = (
    field:
      | keyof Data
      | EFilterOperator.AND
      | EFilterOperator.OR
      | EFilterOperator.EMPTY
  ) => {
    switch (field) {
      case EFilterOperator.EMPTY: {
        const newCondition: IFilterConditionDef<Data> = {
          disabled: condition.disabled,
          key: condition.key,
        };
        onChange(newCondition);
        break;
      }
      case EFilterOperator.AND:
      case EFilterOperator.OR: {
        const newCondition: IFilterConditionDef<Data> = {
          prop: field,
          disabled: condition.disabled,
          key: condition.key,
          conditions:
            condition.prop === EFilterOperator.AND ||
            condition.prop === EFilterOperator.OR
              ? condition.conditions
              : [
                  {
                    key: ++FINAL_KEY,
                    disabled: false,
                  },
                ],
        };
        onChange(newCondition);
        break;
      }
      default: {
        onChange({
          prop: field,
          disabled: condition.disabled,
          key: condition.key,
        });
      }
    }
  };

  const onConditionOperatorChanged = (operator: EFilterOperator) => {
    condition.operator = operator;
    const isSameOperatorType =
      condition.operator &&
      condition.operator >= 100 &&
      operator >= 100 &&
      Math.floor(condition.operator / 100) === Math.floor(operator / 100);

    onChange({
      disabled: condition.disabled,
      key: condition.key,
      conditions: condition.conditions,
      operator: condition.operator,
      prop: condition.prop,
      value1: isSameOperatorType ? condition.value1 : undefined,
      value2: isSameOperatorType ? condition.value2 : undefined,
    });
  };

  const onConditionValuesChanged = (
    changedCondition: IFilterConditionDef<Data>
  ) => {
    onChange({ ...changedCondition });
  };

  const onNestedConditionChanged = (
    con: IFilterConditionDef<Data> | null,
    idx: number
  ) => {
    if (condition.conditions == null) return;

    if (con == null) {
      condition.conditions.splice(idx, 1);
    } else {
      condition.conditions[idx] = con;
    }
    onChange({ ...condition });
  };

  const addNestedCondition = () => {
    condition.conditions ??= [];
    condition.conditions.push({ disabled: false, key: ++FINAL_KEY });
    onChange({ ...condition });
  };

  const mappedColumn = useMemo((): ITableFilterColumnDef<Data> | null => {
    if (condition.prop == null) return null;
    return columns.find((c) => c.prop === condition.prop) ?? null;
  }, [columns, condition.prop]);

  const mappedOperators = useMemo(() => {
    if (mappedColumn == null) return [];
    return TableFilterDateTypeToOperations[mappedColumn.type];
  }, [mappedColumn]);

  return (
    <Stack direction={"row"} gap={1}>
      <div>
        <Checkbox
          size="small"
          checked={!condition.disabled}
          onChange={onEnabledChanged}
          disabled={isParentDisabled && parentDisabled}
        />
      </div>
      <Stack direction={"column"} sx={{ flex: 1 }}>
        <Stack direction={"row"} gap={1}>
          {/* Prop */}
          <Select
            disabled={parentDisabled || condition.disabled}
            sx={{
              flex:
                typeof condition.prop === "number" || condition.prop == null
                  ? 1
                  : "unset",
              minWidth: "fit-content",
            }}
            label={"prop"}
            name="prop"
            type="text"
            value={condition.prop ?? EFilterOperator.EMPTY}
            onChange={(event) =>
              onConditionFieldChanged(event.target.value as any)
            }
            variant="standard"
          >
            <MenuItem value={EFilterOperator.EMPTY}>
              {" "}
              {t(`common.filter-operator.${EFilterOperator.EMPTY}`)}
            </MenuItem>
            {columns.map((column) => (
              <MenuItem
                value={column.prop as string}
                key={column.prop as string}
              >
                {column.title}
              </MenuItem>
            ))}
            <MenuItem value={EFilterOperator.AND}>
              {" "}
              {t(`common.filter-operator.${EFilterOperator.AND}`)}
            </MenuItem>
            <MenuItem value={EFilterOperator.OR}>
              {" "}
              {t(`common.filter-operator.${EFilterOperator.OR}`)}
            </MenuItem>
          </Select>

          {/* Operator */}
          {mappedColumn && (
            <>
              <Select
                disabled={parentDisabled || condition.disabled}
                label={"operator"}
                name="operator"
                type="text"
                value={condition.operator ?? EFilterOperator.EMPTY}
                onChange={(event) =>
                  onConditionOperatorChanged(event.target.value as any)
                }
                variant="standard"
              >
                <MenuItem value={EFilterOperator.EMPTY}>
                  {t(`common.filter-operator.${EFilterOperator.EMPTY}`)}
                </MenuItem>
                {mappedOperators.map((operator) => (
                  <MenuItem value={operator} key={operator}>
                    {t(`common.filter-operator.${operator}`)}
                  </MenuItem>
                ))}
              </Select>
            </>
          )}
          {/* Inputs */}

          {/* Number */}
          {mappedColumn?.type === EFilterDataType.NUMBER && (
            <TableFilterRowNumber
              condition={condition}
              onChange={onConditionValuesChanged}
              parentDisabled={parentDisabled}
            />
          )}

          {/* Text */}
          {mappedColumn?.type === EFilterDataType.STRING && (
            <TableFilterRowText
              condition={condition}
              onChange={onConditionValuesChanged}
              parentDisabled={parentDisabled}
            />
          )}

          {/* Date */}
          {(mappedColumn?.type === EFilterDataType.DAY ||
            mappedColumn?.type === EFilterDataType.FULL_DATE ||
            mappedColumn?.type === EFilterDataType.HOUR) && (
            <TableFilterRowDate
              condition={condition}
              onChange={onConditionValuesChanged}
              dataType={mappedColumn.type}
              parentDisabled={parentDisabled}
            />
          )}

          {/* Category */}
          {mappedColumn?.type === EFilterDataType.CATEGORY && (
            <TableFilterRowCategory
              condition={condition}
              onChange={onConditionValuesChanged}
              categories={mappedColumn.categories ?? []}
              parentDisabled={parentDisabled}
            />
          )}
        </Stack>
        <Box sx={{ borderLeft: "1px solid red", px: 1, py: 0 }}>
          {/* Nested row for AND/OR  */}
          {(condition.prop === EFilterOperator.AND ||
            condition.prop === EFilterOperator.OR) && (
            <>
              {(condition.conditions ?? []).map((con, idx) => (
                <TableFilterRow
                  columns={columns}
                  condition={con}
                  parentDisabled={parentDisabled || condition.disabled}
                  isParentDisabled={parentDisabled || condition.disabled}
                  key={con.key}
                  onChange={(conn) => onNestedConditionChanged(conn, idx)}
                />
              ))}
            </>
          )}
        </Box>

        {/* Button add */}
        {(condition.prop === EFilterOperator.AND ||
          condition.prop === EFilterOperator.OR) && (
          <Button
            sx={{ my: 0.5, py: 0, fontSize: "12px" }}
            variant="outlined"
            onClick={addNestedCondition}
            disabled={parentDisabled}
          >
            {"+"}
          </Button>
        )}
      </Stack>
      <div>
        <IconButton size="small" onClick={onRemoved} color="error">
          <ClearOutlined />
        </IconButton>
      </div>
    </Stack>
  );
}
