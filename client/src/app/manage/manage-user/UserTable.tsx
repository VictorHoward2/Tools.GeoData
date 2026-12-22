import { Box } from "@mui/material";
import { DataGrid, DataGridProps, GridColDef } from "@mui/x-data-grid";
import { ISocketUserData, IUserExposedDetail } from "../../../api/data";
import React, { useMemo } from "react";
import { format } from "date-fns";
import { EDateFormat, EUserRole } from "../../../data";
import i18n from "../../../config/i18n";
import { datagridI18n } from "../../../config/common";
import useTableFilter from "../../common/table-filter/useTableFilter";
import { EFilterDataType } from "../../../data/table-filter";
import TableFilterButton from "../../common/table-filter/TableFilterButton";
import { ITableFilterColumnDef } from "../../common/table-filter/TableFilterContainer";

const filterColumns: ITableFilterColumnDef<IUserExposedDetail>[] = [
  {
    prop: "username",
    title: i18n.t("page.manage-user.table.username"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "active",
    title: i18n.t("page.manage-user.table.status"),
    type: EFilterDataType.CATEGORY,
    categories: [
      {
        value: true,
        name: i18n.t("common.constant.user.active"),
      },
      {
        value: false,
        name: i18n.t("common.constant.user.inactive"),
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
    prop: "updatedAt",
    title: i18n.t("page.manage-seri.table.updated-at"),
    type: EFilterDataType.DAY,
  },
  {
    prop: "createdBy.fullname",
    title: i18n.t("page.manage-seri.table.created-by"),
    type: EFilterDataType.STRING,
  },
  {
    prop: "updatedBy",
    title: i18n.t("page.manage-seri.table.updated-by"),
    type: EFilterDataType.STRING,
  },
];

export interface IUserTableRow extends IUserExposedDetail {
  createdAtDate: string;
  updatedAtDate: string;
  createdByName?: string;
  updatedByName?: string;
  onlineCount: number;
}

const columns: GridColDef<IUserTableRow>[] = [
  {
    field: "username",
    headerName: i18n.t("page.manage-user.table.username"),
    width: 150,
  },
  {
    field: "active",
    headerName: i18n.t("page.manage-user.table.status"),
    width: 100,
    valueFormatter: (value: boolean) => {
      return value
        ? i18n.t("common.constant.user.active")
        : i18n.t("common.constant.user.inactive");
    },
  },
  {
    field: "onlineCount",
    headerName: i18n.t("page.manage-user.table.online"),
    width: 130,
    align: "center",
  },
  {
    field: "fullname",
    headerName: i18n.t("page.manage-user.table.fullname"),
    width: 150,
  },
  {
    field: "role",
    headerName: i18n.t("page.manage-user.table.role"),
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
    headerName: i18n.t("page.manage-user.table.email"),
    width: 180,
  },
  {
    field: "phone",
    headerName: i18n.t("page.manage-user.table.phone"),
    width: 100,
  },
  {
    field: "unit",
    headerName: i18n.t("page.manage-user.table.unit"),
    width: 250,
  },
  {
    field: "createdAtDate",
    headerName: i18n.t("page.manage-user.table.created-at"),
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
  {
    field: "updatedByName",
    headerName: i18n.t("page.manage-user.table.updated-by"),
    width: 150,
  },
];

interface IProps extends Omit<DataGridProps, "columns"> {
  users: IUserExposedDetail[];
  socketUserMap: Record<string, ISocketUserData>;
}

const UserTable = React.forwardRef<HTMLDivElement, IProps>((props, ref) => {
  const { users, socketUserMap, ...rest } = props;

  const parseds = useMemo((): IUserTableRow[] => {
    const rows: IUserTableRow[] = [];
    users.forEach((user) => {
      const socketIds = socketUserMap[user._id]?.socketIds ?? [];
      rows.push({
        ...user,
        createdAtDate: format(new Date(user.createdAt), EDateFormat.FULL_DATE),
        updatedAtDate: format(new Date(user.updatedAt), EDateFormat.FULL_DATE),
        createdByName: user.createdBy?.fullname ?? undefined,
        updatedByName: user.updatedBy?.fullname ?? undefined,
        onlineCount: socketIds.length,
      });
    });

    return rows;
  }, [socketUserMap, users]);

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
});

export default UserTable;
