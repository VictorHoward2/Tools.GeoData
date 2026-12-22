import { Box } from "@mui/material";
import { DataGrid, DataGridProps, GridColDef } from "@mui/x-data-grid";
import { IAccountRequestExposedDetail } from "../../../api/data";
import React, { useMemo } from "react";
import { format } from "date-fns";
import {
  EDateFormat,
  EUserAccountRequestStatus,
  EUserRole,
} from "../../../data";
import { datagridI18n } from "../../../config/common";
import i18n from "../../../config/i18n";
import { EFilterDataType } from "../../../data/table-filter";
import TableFilterButton from "../../common/table-filter/TableFilterButton";
import { ITableFilterColumnDef } from "../../common/table-filter/TableFilterContainer";
import useTableFilter from "../../common/table-filter/useTableFilter";

const filterColumns: ITableFilterColumnDef<IAccountRequestTableRow>[] = [
  {
    prop: "username",
    title: i18n.t("page.manage-user.table.username"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "status",
    title: i18n.t("page.manage-request.table.status"),
    type: EFilterDataType.CATEGORY,
    categories: [
      {
        value: EUserAccountRequestStatus.PENDING,
        name: i18n.t("common.constant.request-status.pending"),
      },
      {
        value: EUserAccountRequestStatus.APPROVED,
        name: i18n.t("common.constant.request-status.approved"),
      },
      {
        value: EUserAccountRequestStatus.REJECTED,
        name: i18n.t("common.constant.request-status.rejected"),
      },
    ],
  },
  {
    prop: "fullname",
    title: i18n.t("page.manage-user.table.fullname"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "role",
    title: i18n.t("page.manage-user.table.role"),
    type: EFilterDataType.CATEGORY,
    categories: [
      { value: EUserRole.ADMIN, name: i18n.t("common.constant.user.admin") },
      { value: EUserRole.USER, name: i18n.t("common.constant.user.user") },
    ],
  },
  {
    prop: "email",
    title: i18n.t("page.manage-user.table.email"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "phone",
    title: i18n.t("page.manage-user.table.phone"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "unit",
    title: i18n.t("page.manage-user.table.unit"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "createdAt",
    title: i18n.t("page.manage-seri.table.created-at"),
    type: EFilterDataType.DAY,
  },
  {
    prop: "approvedAt",
    title: i18n.t("page.manage-request.table.approved-at"),
    type: EFilterDataType.DAY,
  },
  {
    prop: "approvedByName",
    title: i18n.t("page.manage-request.table.approved-by"),
    type: EFilterDataType.STRING,
  },
];

export interface IAccountRequestTableRow extends IAccountRequestExposedDetail {
  createdAtDate: string;
  approvedAtDate?: string;
  approvedByName?: string;
}

const columns: GridColDef[] = [
  {
    field: "username",
    headerName: i18n.t("page.manage-request.table.username"),
    width: 150,
  },
  {
    field: "status",
    headerName: i18n.t("page.manage-request.table.status"),
    width: 150,
    valueFormatter: (value: EUserAccountRequestStatus) => {
      switch (value) {
        case EUserAccountRequestStatus.PENDING:
          return i18n.t("common.constant.request-status.pending");
        case EUserAccountRequestStatus.APPROVED:
          return i18n.t("common.constant.request-status.approved");
        case EUserAccountRequestStatus.REJECTED:
          return i18n.t("common.constant.request-status.rejected");
      }
      return "";
    },
    align: "center",
    headerAlign: "center",
  },
  {
    field: "fullname",
    headerName: i18n.t("page.manage-request.table.fullname"),
    width: 150,
  },
  {
    field: "role",
    headerName: i18n.t("page.manage-request.table.role"),
    width: 120,
    valueFormatter: (value: EUserRole) => {
      switch (value) {
        case EUserRole.ADMIN:
          return i18n.t("common.constant.user.admin");
        case EUserRole.USER:
          return i18n.t("common.constant.user.user");
      }
      return "";
    },
    align: "center",
    headerAlign: "center",
  },
  {
    field: "email",
    headerName: i18n.t("page.manage-request.table.email"),
    width: 180,
  },
  {
    field: "phone",
    headerName: i18n.t("page.manage-request.table.phone"),
    width: 100,
  },
  {
    field: "unit",
    headerName: i18n.t("page.manage-request.table.unit"),
    width: 250,
  },
  {
    field: "createdAtDate",
    headerName: i18n.t("page.manage-request.table.created-at"),
    width: 180,
  },
  {
    field: "approvedAtDate",
    headerName: i18n.t("page.manage-request.table.approved-at"),
    width: 180,
  },
  {
    field: "approvedByName",
    headerName: i18n.t("page.manage-request.table.approved-by"),
    width: 150,
  },
];

interface IProps extends Omit<DataGridProps, "columns"> {
  requests: IAccountRequestExposedDetail[];
}

const AccountRequestTable = React.forwardRef<HTMLDivElement, IProps>(
  (props, ref) => {
    const { requests, ...rest } = props;

    const parseds = useMemo((): IAccountRequestTableRow[] => {
      const rows: IAccountRequestTableRow[] = [];
      requests.forEach((request) => {
        rows.push({
          ...request,
          createdAtDate: format(
            new Date(request.createdAt),
            EDateFormat.FULL_DATE
          ),
          approvedAtDate: request.approvedAt
            ? format(new Date(request.approvedAt), EDateFormat.FULL_DATE)
            : undefined,
          approvedByName: request.approvedBy?.fullname ?? undefined,
        });
      });

      return rows;
    }, [requests]);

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
            columns={columns}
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
  }
);

export default AccountRequestTable;
