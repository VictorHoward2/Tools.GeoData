import { Box } from "@mui/material";
import { DataGrid, DataGridProps, GridColDef } from "@mui/x-data-grid";
import { ISeriExposedDetail } from "../../../api/data";
import React, { useMemo } from "react";
import { format } from "date-fns";
import { EDateFormat } from "../../../data";
import { datagridI18n } from "../../../config/common";
import i18n from "../../../config/i18n";
import useTableFilter from "../../common/table-filter/useTableFilter";
import TableFilterButton from "../../common/table-filter/TableFilterButton";
import { ITableFilterColumnDef } from "../../common/table-filter/TableFilterContainer";
import { EFilterDataType } from "../../../data/table-filter";

const filterColumns: ITableFilterColumnDef<ISeriTableRow>[] = [
  {
    prop: "value",
    title: i18n.t("page.manage-seri.table.value"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "phone",
    title: i18n.t("page.manage-seri.table.phone"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "unit",
    title: i18n.t("page.manage-seri.table.unit"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "createdAt",
    title: i18n.t("page.manage-seri.table.created-at"),
    type: EFilterDataType.DAY,
  },
  {
    prop: "updatedAt",
    title: i18n.t("page.manage-seri.table.updated-at"),
    type: EFilterDataType.DAY,
  },
  {
    prop: "createdByName",
    title: i18n.t("page.manage-seri.table.created-by"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "updatedByName",
    title: i18n.t("page.manage-seri.table.updated-by"),
    type: EFilterDataType.STRING,
  },
];

export interface ISeriTableRow extends ISeriExposedDetail {
  createdAtDate: string;
  updatedAtDate: string;
  createdByName?: string;
  updatedByName?: string;
}

const columns: GridColDef[] = [
  {
    field: "value",
    headerName: i18n.t("page.manage-seri.table.value"),
    width: 100,
  },
  {
    field: "phone",
    headerName: i18n.t("page.manage-seri.table.phone"),
    width: 130,
  },
  {
    field: "unit",
    headerName: i18n.t("page.manage-seri.table.unit"),
    width: 250,
  },
  {
    field: "createdAtDate",
    headerName: i18n.t("page.manage-seri.table.created-at"),
    width: 180,
  },
  {
    field: "updatedAtDate",
    headerName: i18n.t("page.manage-seri.table.updated-at"),
    width: 180,
  },
  {
    field: "createdByName",
    headerName: i18n.t("page.manage-seri.table.created-by"),
    width: 150,
  },
  {
    field: "updatedByName",
    headerName: i18n.t("page.manage-seri.table.updated-by"),
    width: 150,
  },
];

interface IProps extends Omit<DataGridProps, "columns"> {
  series: ISeriExposedDetail[];
  hideColumns?: string[];
}

const SeriTable = React.forwardRef<HTMLDivElement, IProps>((props, ref) => {
  const { series, hideColumns, ...rest } = props;

  const calcColumns = useMemo(() => {
    if (!hideColumns) return columns;
    else return columns.filter((c) => !hideColumns.includes(c.field));
  }, [hideColumns]);

  const parseds = useMemo((): ISeriTableRow[] => {
    const rows: ISeriTableRow[] = [];
    series.forEach((user) => {
      rows.push({
        ...user,
        createdAtDate: format(new Date(user.createdAt), EDateFormat.FULL_DATE),
        updatedAtDate: format(new Date(user.updatedAt), EDateFormat.FULL_DATE),
        createdByName: user.createdBy?.fullname ?? undefined,
        updatedByName: user.updatedBy?.fullname ?? undefined,
      });
    });
    return rows;
  }, [series]);

  const { conditions, filtered, updateConditions } = useTableFilter(parseds);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        width: "100%",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "flex-end", px: 1.5, py: 0.75 }}>
        <TableFilterButton
          columns={filterColumns}
          onChanged={updateConditions}
          conditions={conditions}
        />
      </Box>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <DataGrid
          ref={ref}
          {...rest}
          localeText={datagridI18n}
          getRowId={(row) => row?._id}
          rows={filtered}
          columns={calcColumns}
          disableColumnFilter
          sx={{
            "& .MuiDataGrid-root": {
              border: "none",
            },
            "& .MuiDataGrid-cell": {
              wordWrap: "break-word",
              whiteSpace: "normal",
            },
            "& .MuiDataGrid-columnHeaderTitle": {
              fontWeight: "bold",
            },
          }}
        />
      </Box>
    </Box>
  );
});

export default SeriTable;
