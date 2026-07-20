import { Stack, TextField } from "@mui/material";
import {
  EFilterOperator,
  IDataRow,
  IFilterConditionDef,
  isMultipleInputFields,
} from "../../../data/table-filter";
import { ChangeEvent } from "react";

interface IProps<Data extends IDataRow> {
  condition: IFilterConditionDef<Data>;
  onChange: (condition: IFilterConditionDef<Data>) => void;
  parentDisabled: boolean;
}
export default function TableFilterRowNumber<Data extends IDataRow>({
  condition,
  onChange,
  parentDisabled,
}: IProps<Data>) {
  const onInputValue1Changed = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    condition.value1 = +event.target.value;
    onChange(condition);
  };

  const onInputValue2Changed = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    condition.value2 = +event.target.value;
    onChange(condition);
  };

  return (
    <Stack direction={"row"} gap={1}>
      {condition.operator != null &&
        condition.operator !== EFilterOperator.EMPTY && (
          <TextField
            disabled={parentDisabled || condition.disabled}
            type="number"
            value={condition.value1 ?? null}
            onChange={onInputValue1Changed}
            variant="standard"
            sx={{ width: "100px" }}
          />
        )}
      {isMultipleInputFields(condition.operator) && (
        <TextField
          disabled={parentDisabled || condition.disabled}
          type="number"
          value={condition.value2 ?? null}
          onChange={onInputValue2Changed}
          variant="standard"
          sx={{ width: "100px" }}
        />
      )}
    </Stack>
  );
}
