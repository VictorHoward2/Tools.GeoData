import React from "react";
import { Box, Chip, Stack, Typography } from "@mui/material";
import { DataGrid, DataGridProps, GridColDef } from "@mui/x-data-grid";
import { ISeriDataExposed } from "../../api/data";
import { useTranslation } from "react-i18next";
import { datagridI18n } from "../../config/common";
import i18n from "../../config/i18n";
import { EFilterDataType } from "../../data/table-filter";
import { ITableFilterColumnDef } from "../common/table-filter/TableFilterContainer";
import useTableFilter from "../common/table-filter/useTableFilter";
import TableFilterButton from "../common/table-filter/TableFilterButton";

const filterColumns: ITableFilterColumnDef<ISeriDataRow>[] = [
  {
    prop: "longitude",
    title: i18n.t("page.seri-data-viewer.table.longitude"),
    type: EFilterDataType.NUMBER,
  },
  {
    prop: "latitude",
    title: i18n.t("page.seri-data-viewer.table.latitude"),
    type: EFilterDataType.NUMBER,
  },
  {
    prop: "mode",
    title: i18n.t("page.seri-data-viewer.table.mode"),
    type: EFilterDataType.NUMBER,
  },
  {
    prop: "draDoseRate",
    title: i18n.t("page.seri-data-viewer.table.draDoseRate"),
    type: EFilterDataType.NUMBER,
  },
  {
    prop: "draDose",
    title: i18n.t("page.seri-data-viewer.table.draDose"),
    type: EFilterDataType.NUMBER,
  },
  {
    prop: "neutron",
    title: i18n.t("page.seri-data-viewer.table.neutron"),
    type: EFilterDataType.NUMBER,
  },
  {
    prop: "actAlpha",
    title: i18n.t("page.seri-data-viewer.table.actAlpha"),
    type: EFilterDataType.NUMBER,
  },
  {
    prop: "actBeta",
    title: i18n.t("page.seri-data-viewer.table.actBeta"),
    type: EFilterDataType.NUMBER,
  },
  {
    prop: "actGamma",
    title: i18n.t("page.seri-data-viewer.table.actGamma"),
    type: EFilterDataType.NUMBER,
  },
];

export interface ISeriDataRow extends ISeriDataExposed {
  day: string;
  hour: string;
  hourDay: string;
  date: number;
}

interface IProps extends Omit<DataGridProps, "columns"> {
  data: ISeriDataRow[];
  title?: string;
}

const SeriDataTable = React.forwardRef<HTMLDivElement, IProps>((props, ref) => {
  const { data, title, ...rest } = props;

  const { t } = useTranslation();

  const columns: GridColDef[] = [
    {
      field: "hourDay",
      headerName: t("page.seri-data-viewer.table.day"),
      width: 170,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "longitude",
      headerName: t("page.seri-data-viewer.table.longitude"),
      width: 120,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "latitude",
      headerName: t("page.seri-data-viewer.table.latitude"),
      width: 120,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "mode",
      headerName: t("page.seri-data-viewer.table.mode"),
      width: 80,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "draDoseRate",
      headerName: t("page.seri-data-viewer.table.draDoseRate"),
      width: 120,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "draDose",
      headerName: t("page.seri-data-viewer.table.draDose"),
      width: 120,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "neutron",
      headerName: t("page.seri-data-viewer.table.neutron"),
      width: 120,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "actAlpha",
      headerName: t("page.seri-data-viewer.table.actAlpha"),
      width: 120,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "actBeta",
      headerName: t("page.seri-data-viewer.table.actBeta"),
      width: 120,
      align: "center",
      headerAlign: "center",
    },
    {
      field: "actGamma",
      headerName: t("page.seri-data-viewer.table.actGamma"),
      width: 120,
      align: "center",
      headerAlign: "center",
    },
  ];

  const { conditions, filtered, updateConditions } = useTableFilter(data);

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
            {title ?? "Dữ liệu đo"}
          </Typography>
          <Chip
            label={`${filtered.length} bản ghi`}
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
        <TableFilterButton
          columns={filterColumns}
          onChanged={updateConditions}
          conditions={conditions}
        />
      </Stack>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <DataGrid
          ref={ref}
          {...rest}
          getRowId={(row) => row?._id}
          rows={filtered}
          columns={columns}
          localeText={datagridI18n}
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

export default SeriDataTable;
