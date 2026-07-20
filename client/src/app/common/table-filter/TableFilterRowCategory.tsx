import { Autocomplete, Chip, Stack, TextField } from "@mui/material";
import {
  EFilterOperator,
  IDataRow,
  IFilterConditionDef,
  isMultipleSelectFields,
} from "../../../data/table-filter";
import { useMemo } from "react";

export interface IFilterConditionCategory {
  value: unknown;
  name: string;
}
interface IProps<Data extends IDataRow> {
  condition: IFilterConditionDef<Data>;
  onChange: (condition: IFilterConditionDef<Data>) => void;
  categories: IFilterConditionCategory[];
  parentDisabled: boolean;
}
export default function TableFilterRowCategory<Data extends IDataRow>({
  condition,
  onChange,
  categories,
  parentDisabled,
}: IProps<Data>) {
  const values = useMemo((): IFilterConditionCategory[] => {
    const value = condition.value1;
    if (value == null) return [];
    if (Array.isArray(value)) {
      return categories.filter((cate) => value.includes(cate.value));
    } else {
      return categories.filter((cate) => value === cate.value);
    }
  }, [condition.value1, categories]);

  const onInputValueChanged = (value: any) => {
    if (isMultipleSelectFields(condition.operator)) {
      if (Array.isArray(value)) {
        condition.value1 = value.map((v) => v.value);
      } else {
        condition.value1 = [value.value];
      }
    } else {
      if (Array.isArray(value)) {
        condition.value1 = value[value.length - 1]?.value ?? null;
      } else {
        condition.value1 = value.value;
      }
    }
    onChange(condition);
  };

  return (
    <Stack direction={"row"} gap={1}>
      {condition.operator != null &&
        condition.operator !== EFilterOperator.EMPTY && (
          <Autocomplete
            disabled={parentDisabled || condition.disabled}
            multiple={true}
            disableClearable
            disableCloseOnSelect
            openOnFocus
            blurOnSelect
            options={categories}
            renderInput={(params) => (
              <TextField {...params} variant="standard" />
            )}
            selectOnFocus={false}
            onChange={(_, value) => onInputValueChanged(value)}
            getOptionLabel={(option) => {
              if (Array.isArray(option)) return option[0].name;
              return option.name;
            }}
            isOptionEqualToValue={(option, value) => {
              return option.value === value.value;
            }}
            value={values}
            sx={{
              "& .MuiInputBase-root": {
                minHeight: "32px",
                height: "32px",
                padding: "0px 0px",
                minWidth: "200px",
              },
              "& .MuiInputBase-input": {
                padding: "2px",
                fontSize: "14px",
              },
              "& .MuiChip-root": { height: 24, fontSize: 12, padding: "0 0px" },
            }}
            renderTags={(value, getTagProps) => {
              if (value.length === 0) return null;

              const chips = [];

              chips.push(
                <Chip
                  label={value[0].name}
                  {...getTagProps({ index: 0 })}
                  sx={{ height: 24, fontSize: 12, padding: "0 4px" }}
                />
              );

              if (value.length > 1) {
                chips.push(
                  <Chip
                    key="more"
                    label={`+${value.length - 1}`}
                    sx={{ height: 24, fontSize: 12, padding: "0 4px" }}
                  />
                );
              }

              return chips;
            }}
          />
        )}
    </Stack>
  );
}
