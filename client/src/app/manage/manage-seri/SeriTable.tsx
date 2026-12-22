import { Box, Chip, Stack, Typography } from "@mui/material";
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
  title?: string;
  headerExtra?: React.ReactNode;
}

const SeriTable = React.forwardRef<HTMLDivElement, IProps>((props, ref) => {
  const { series, hideColumns, title, headerExtra, ...rest } = props;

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
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{
          px: 2,
          py: 1,
          borderBottom: "1px solid #e2e8f0",
          backgroundColor: "#fafbfc",
          flexShrink: 0,
        }}
        gap={1}
      >
        <Stack direction="row" alignItems="center" gap={1} sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle2"
            fontWeight={700}
            color="text.primary"
            noWrap
          >
            {title ?? "Danh sách thiết bị"}
          </Typography>
          <Chip
            label={`${filtered.length} thiết bị`}
            size="small"
            sx={{
              height: 22,
              fontSize: "0.75rem",
              fontWeight: 600,
              backgroundColor: "#e0f2fe",
              color: "#0369a1",
            }}
          />
        </Stack>
        <Stack direction="row" alignItems="center" gap={1} sx={{ flexShrink: 0 }}>
          {headerExtra}
          <TableFilterButton
            columns={filterColumns}
            onChanged={updateConditions}
            conditions={conditions}
          />
        </Stack>
      </Stack>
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
            border: "none",
            "& .MuiDataGrid-columnHeaders": {
              backgroundColor: "#f8fafc",
              borderBottom: "1px solid #e2e8f0",
            },
            "& .MuiDataGrid-cell": {
              wordWrap: "break-word",
              whiteSpace: "normal",
              borderBottom: "1px solid #f1f5f9",
            },
            "& .MuiDataGrid-columnHeaderTitle": {
              fontWeight: 700,
              color: "#334155",
            },
            "& .MuiDataGrid-footerContainer": {
              borderTop: "1px solid #e2e8f0",
              backgroundColor: "#fafbfc",
            },
          }}
        />
      </Box>
    </Box>
  );
});

export default SeriTable;
