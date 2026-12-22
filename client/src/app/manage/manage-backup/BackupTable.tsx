import { Box } from "@mui/material";
import { DataGrid, DataGridProps, GridColDef } from "@mui/x-data-grid";
import { IBackupExposedDetail } from "../../../api/data";
import React, { useMemo } from "react";
import { format } from "date-fns";
import { EDateFormat } from "../../../data";
import { datagridI18n } from "../../../config/common";
import i18n from "../../../config/i18n";
import { EBackupCategory, EBackupStatus } from "../../../data/constant";
import { EFilterDataType } from "../../../data/table-filter";
import TableFilterButton from "../../common/table-filter/TableFilterButton";
import { ITableFilterColumnDef } from "../../common/table-filter/TableFilterContainer";
import useTableFilter from "../../common/table-filter/useTableFilter";

const filterColumns: ITableFilterColumnDef<IBackupTableRow>[] = [
  {
    prop: "date",
    title: i18n.t("page.manage-backup.table.date"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "runDate",
    title: i18n.t("page.manage-backup.table.run-date"),
    type: EFilterDataType.FULL_DATE,
  },
  {
    prop: "category",
    title: i18n.t("page.manage-backup.table.category"),
    type: EFilterDataType.CATEGORY,
    categories: [
      {
        value: EBackupCategory.SERI,
        name: i18n.t("common.constant.backup-category.seri"),
      },
      {
        value: EBackupCategory.SERI_DATA,
        name: i18n.t("common.constant.backup-category.seri-data"),
      },
    ],
  },
  {
    prop: "status",
    title: i18n.t("page.manage-backup.table.status"),
    type: EFilterDataType.CATEGORY,
    categories: [
      {
        value: EBackupStatus.PENDING,
        name: i18n.t("common.constant.backup-status.pending"),
      },
      {
        value: EBackupStatus.RUNNING,
        name: i18n.t("common.constant.backup-status.running"),
      },
      {
        value: EBackupStatus.SUCCESS,
        name: i18n.t("common.constant.backup-status.success"),
      },
      {
        value: EBackupStatus.CANCEL,
        name: i18n.t("common.constant.backup-status.cancel"),
      },
      {
        value: EBackupStatus.ERROR,
        name: i18n.t("common.constant.backup-status.error"),
      },
    ],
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
    prop: "createdBy",
    title: i18n.t("page.manage-seri.table.created-by"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "updatedBy",
    title: i18n.t("page.manage-seri.table.updated-by"),
    type: EFilterDataType.STRING,
  },
];

export interface IBackupTableRow extends Omit<IBackupExposedDetail, "runDate"> {
  createdAtDate: string;
  updatedAtDate: string;
  createdByName?: string;
  updatedByName?: string;
  runDate: string;
}

const columns: GridColDef[] = [
  {
    field: "date",
    headerName: i18n.t("page.manage-backup.table.date"),
    width: 120,
  },
  {
    field: "runDate",
    headerName: i18n.t("page.manage-backup.table.run-date"),
    width: 180,
  },
  {
    field: "category",
    headerName: i18n.t("page.manage-backup.table.category"),
    width: 140,
    valueFormatter: (value: EBackupCategory) => {
      switch (value) {
        case EBackupCategory.SERI:
          return i18n.t("common.constant.backup-category.seri");
        case EBackupCategory.SERI_DATA:
          return i18n.t("common.constant.backup-category.seri-data");
        case EBackupCategory.LOGS:
          return "";
      }
      return "";
    },
    align: "left",
    headerAlign: "center",
  },
  {
    field: "status",
    headerName: i18n.t("page.manage-backup.table.status"),
    width: 120,
    valueFormatter: (value: EBackupStatus) => {
      switch (value) {
        case EBackupStatus.PENDING:
          return i18n.t("common.constant.backup-status.pending");
        case EBackupStatus.RUNNING:
          return i18n.t("common.constant.backup-status.running");
        case EBackupStatus.SUCCESS:
          return i18n.t("common.constant.backup-status.success");
        case EBackupStatus.CANCEL:
          return i18n.t("common.constant.backup-status.cancel");
        case EBackupStatus.ERROR:
          return i18n.t("common.constant.backup-status.error");
      }
      return "";
    },
    align: "center",
    headerAlign: "center",
  },
  {
    field: "createdAtDate",
    headerName: i18n.t("page.manage-backup.table.created-at"),
    width: 180,
  },
  {
    field: "updatedAtDate",
    headerName: i18n.t("page.manage-user.table.updated-at"),
    width: 180,
  },
  {
    field: "createdByName",
    headerName: i18n.t("page.manage-user.table.created-by"),
    width: 150,
  },
];

interface IProps extends Omit<DataGridProps, "columns"> {
  backups: IBackupExposedDetail[];
  hideColumns?: string[];
}

const BackupTable = React.forwardRef<HTMLDivElement, IProps>((props, ref) => {
  const { backups, hideColumns, ...rest } = props;

  const calcColumns = useMemo(() => {
    if (!hideColumns) return columns;
    else return columns.filter((c) => !hideColumns.includes(c.field));
  }, [hideColumns]);

  const parseds = useMemo((): IBackupTableRow[] => {
    const rows: IBackupTableRow[] = [];
    backups.forEach((user) => {
      rows.push({
        ...user,
        createdAtDate: format(new Date(user.createdAt), EDateFormat.FULL_DATE),
        updatedAtDate: format(new Date(user.updatedAt), EDateFormat.FULL_DATE),
        runDate: format(new Date(user.runDate), EDateFormat.FULL_DATE),
        createdByName: user.createdBy?.fullname ?? undefined,
        updatedByName: user.updatedBy?.fullname ?? undefined,
      });
    });
    return rows;
  }, [backups]);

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

export default BackupTable;
