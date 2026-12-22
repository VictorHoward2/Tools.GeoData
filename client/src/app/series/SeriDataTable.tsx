import React from "react";
import { Box } from "@mui/material";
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
}

const SeriDataTable = React.forwardRef<HTMLDivElement, IProps>((props, ref) => {
  const { data, ...rest } = props;

  const { t } = useTranslation();

  const columns: GridColDef[] = [
    {
      field: "hourDay",
      headerName: t("page.seri-data-viewer.table.day"),
      width: 220,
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
          getRowId={(row) => row?._id}
          rows={filtered}
          columns={columns}
          localeText={datagridI18n}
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

export default SeriDataTable;
