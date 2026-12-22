import { Box, Button } from "@mui/material";
import {
  EFilterDataType,
  IDataRow,
  IFilterConditionDef,
} from "../../../data/table-filter";
import TableFilterRow from "./TableFilterRow";
import { IFilterConditionCategory } from "./TableFilterRowCategory";

export interface ITableFilterColumnDef<Data extends IDataRow> {
  prop: keyof Data | string;
  type: EFilterDataType;
  title: string;
  categories?: IFilterConditionCategory[];
}

interface IProps<Data extends IDataRow> {
  columns: ITableFilterColumnDef<Data>[];
  onChanged: (conditions: IFilterConditionDef<Data>[]) => void;
  conditions: IFilterConditionDef<Data>[];
}

let FINAL_KEY = 0;

export default function TableFilerContainer<Data extends IDataRow>({
  columns,
  onChanged,
  conditions,
}: IProps<Data>) {
  const onConditionChanged = (
    condition: IFilterConditionDef<Data> | null,
    idx: number
  ) => {
    const _conditions = [...conditions];
    if (condition == null) {
      _conditions.splice(idx, 1);
    } else {
      _conditions[idx] = condition;
    }
    onChanged && onChanged(_conditions);
  };

  const addCondition = () => {
    onChanged &&
      onChanged([...conditions, { disabled: false, key: ++FINAL_KEY }]);
  };

  return (
    <Box
      sx={{
        width: "100%",
        height: "100%",
        minWidth: "min(600px, 90vw)",
        maxWidth: "90vw",
        pb: 1
      }}
    >
      {conditions.map((condition, idx) => (
        <TableFilterRow
          columns={columns}
          condition={condition}
          parentDisabled={condition.disabled}
          isParentDisabled={false}
          key={condition.key}
          onChange={(condition) => onConditionChanged(condition, idx)}
        />
      ))}
      <Button
        sx={{ my: 0.5, py: 0, fontSize: "12px" }}
        fullWidth
        variant="outlined"
        onClick={addCondition}
      >
        +
      </Button>
    </Box>
  );
}
