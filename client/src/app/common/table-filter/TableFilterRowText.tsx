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
export default function TableFilterRowText<Data extends IDataRow>({
  condition,
  onChange,
  parentDisabled,
}: IProps<Data>) {
  const onInputValue1Changed = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    condition.value1 = event.target.value;
    onChange(condition);
  };

  const onInputValue2Changed = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    condition.value2 = event.target.value;
    onChange(condition);
  };

  return (
    <Stack direction={"row"} gap={1}>
      {condition.operator != null &&
        condition.operator !== EFilterOperator.EMPTY && (
          <TextField
            disabled={parentDisabled || condition.disabled}
            type="text"
            value={condition.value1 ?? ""}
            onChange={onInputValue1Changed}
            variant="standard"
          />
        )}

      {isMultipleInputFields(condition.operator) && (
        <TextField
          disabled={parentDisabled || condition.disabled}
          type="text"
          value={condition.value1 ?? ""}
          onChange={onInputValue2Changed}
          variant="standard"
        />
      )}
    </Stack>
  );
}
