import { Stack } from "@mui/material";
import {
  EFilterDataType,
  EFilterOperator,
  IDataRow,
  IFilterConditionDef,
  isMultipleInputFields,
} from "../../../data/table-filter";
import { DateTimePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs, { Dayjs } from "dayjs";
import { useMemo } from "react";

interface IProps<Data extends IDataRow> {
  condition: IFilterConditionDef<Data>;
  onChange: (condition: IFilterConditionDef<Data>) => void;
  dataType: EFilterDataType;
  parentDisabled: boolean;
}
export default function TableFilterRowDate<Data extends IDataRow>({
  condition,
  onChange,
  dataType,
  parentDisabled,
}: IProps<Data>) {
  const onInputValue1Changed = (date: Dayjs | null) => {
    condition.value1 = date?.toDate();
    onChange(condition);
  };

  const onInputValue2Changed = (date: Dayjs | null) => {
    condition.value2 = date?.toDate();
    onChange(condition);
  };

  const dateFormat = useMemo(() => {
    switch (dataType) {
      case EFilterDataType.FULL_DATE:
        return "YYYY/MM/DD HH:MM:SS";
      case EFilterDataType.DAY:
        return "YYYY/MM/DD";
      case EFilterDataType.HOUR:
        return "HH:MM:SS";
    }
    return "YYYY/MM/DD HH:MM:SS";
  }, [dataType]);
  return (
    <Stack direction={"row"} gap={1}>
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        {condition.operator != null &&
          condition.operator !== EFilterOperator.EMPTY && (
            <DateTimePicker
              disabled={parentDisabled || condition.disabled}
              value={
                condition.value1
                  ? dayjs(new Date(condition.value1 as any))
                  : null
              }
              onChange={onInputValue1Changed}
              ampm={false}
              format={dateFormat}
              sx={{
                "& .MuiInputBase-root": {
                  minHeight: "32px",
                  padding: "2px 4px",
                },
                "& .MuiInputBase-input": {
                  padding: "4px",
                  fontSize: "14px",
                },
              }}
              slotProps={{
                textField: {
                  variant: "standard",
                },
              }}
            />
          )}
        {isMultipleInputFields(condition.operator) && (
          <DateTimePicker
            disabled={parentDisabled || condition.disabled}
            value={
              condition.value2 ? dayjs(new Date(condition.value2 as any)) : null
            }
            onChange={onInputValue2Changed}
            ampm={false}
            format={dateFormat}
            sx={{
              "& .MuiInputBase-root": {
                minHeight: "32px",
                padding: "2px 4px",
              },
              "& .MuiInputBase-input": {
                padding: "4px",
                fontSize: "14px",
              },
            }}
            slotProps={{
              textField: {
                variant: "standard",
              },
            }}
          />
        )}
      </LocalizationProvider>
    </Stack>
  );
}
