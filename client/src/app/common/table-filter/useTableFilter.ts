import { useCallback, useMemo, useState } from "react";
import {
  exeFilterRow,
  FFilterExecutor,
  IDataRow,
  IFilterConditionDef,
} from "../../../data/table-filter";

/**
 *
 * @param data
 * @param defaultConditions
 * @param customExecutor
 * @returns
 */
export default function useTableFilter<Data extends IDataRow>(
  data: Data[],
  defConditions?: IFilterConditionDef<Data>[],
  customExecutor?: FFilterExecutor
) {
  const [conditions, setConditions] = useState<IFilterConditionDef<Data>[]>(
    defConditions ? JSON.parse(JSON.stringify(defConditions)) : []
  );

  const filtered = useMemo(() => {
    return data.filter((d) =>
      conditions.every(
        (con) =>
          (customExecutor && customExecutor(d, con)) || exeFilterRow(d, con)
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, conditions]);

  const updateConditions = useCallback(
    (conditions: IFilterConditionDef<Data>[]) => {
      setConditions(conditions);
    },
    []
  );

  return { filtered, updateConditions, conditions };
}
