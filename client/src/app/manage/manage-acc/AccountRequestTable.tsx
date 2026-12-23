import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  CheckCircleOutlineRounded,
  DeleteOutlineRounded,
} from "@mui/icons-material";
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

export const renderRequestStatusChip = (status: EUserAccountRequestStatus) => {
  switch (status) {
    case EUserAccountRequestStatus.PENDING:
      return (
        <Chip
          label={i18n.t("common.constant.request-status.pending")}
          size="small"
          sx={{
            height: 24,
            fontWeight: 600,
            backgroundColor: "#fef3c7",
            color: "#92400e",
          }}
        />
      );
    case EUserAccountRequestStatus.APPROVED:
      return (
        <Chip
          label={i18n.t("common.constant.request-status.approved")}
          size="small"
          sx={{
            height: 24,
            fontWeight: 600,
            backgroundColor: "#dcfce7",
            color: "#166534",
          }}
        />
      );
    case EUserAccountRequestStatus.REJECTED:
      return (
        <Chip
          label={i18n.t("common.constant.request-status.rejected")}
          size="small"
          sx={{
            height: 24,
            fontWeight: 600,
            backgroundColor: "#fee2e2",
            color: "#991b1b",
          }}
        />
      );
    default:
      return null;
  }
};

interface IProps extends Omit<DataGridProps, "columns"> {
  requests: IAccountRequestExposedDetail[];
  onApprove?: (row: IAccountRequestTableRow) => void;
  onDelete?: (row: IAccountRequestTableRow) => void;
  actionLoadingId?: string | null;
  headerExtra?: React.ReactNode;
}

const AccountRequestTable = React.forwardRef<HTMLDivElement, IProps>(
  (props, ref) => {
    const {
      requests,
      onApprove,
      onDelete,
      actionLoadingId,
      headerExtra,
      ...rest
    } = props;

    const parseds = useMemo((): IAccountRequestTableRow[] => {
      return requests.map((request) => ({
        ...request,
        createdAtDate: format(
          new Date(request.createdAt),
          EDateFormat.FULL_DATE
        ),
        approvedAtDate: request.approvedAt
          ? format(new Date(request.approvedAt), EDateFormat.FULL_DATE)
          : undefined,
        approvedByName: request.approvedBy?.fullname ?? undefined,
      }));
    }, [requests]);

    const { conditions, filtered, updateConditions } = useTableFilter(parseds);

    const columns = useMemo((): GridColDef<IAccountRequestTableRow>[] => {
      const base: GridColDef<IAccountRequestTableRow>[] = [
        {
          field: "username",
          headerName: i18n.t("page.manage-request.table.username"),
          width: 150,
        },
        {
          field: "status",
          headerName: i18n.t("page.manage-request.table.status"),
          width: 135,
          align: "center",
          headerAlign: "center",
          renderCell: (params) => renderRequestStatusChip(params.row.status),
        },
      ];

      if (onApprove || onDelete) {
        base.push({
          field: "actions",
          headerName: "Thao tác",
          width: 165,
          sortable: false,
          align: "center",
          headerAlign: "center",
          renderCell: (params) => {
            const row = params.row;
            const isPending = row.status === EUserAccountRequestStatus.PENDING;
            const busy = actionLoadingId === row._id;
            return (
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="center"
                gap={0.75}
                onClick={(e) => e.stopPropagation()}
              >
                {onApprove && isPending && (
                  <Button
                    size="small"
                    variant="contained"
                    color="success"
                    disabled={busy}
                    startIcon={
                      busy ? (
                        <CircularProgress size={14} color="inherit" />
                      ) : (
                        <CheckCircleOutlineRounded sx={{ fontSize: 16 }} />
                      )
                    }
                    onClick={() => onApprove(row)}
                    sx={{
                      textTransform: "none",
                      fontWeight: 600,
                      borderRadius: "8px",
                      px: 1.25,
                      py: 0.35,
                      minWidth: 0,
                      boxShadow: "none",
                      "&:hover": { boxShadow: "none" },
                    }}
                  >
                    Duyệt
                  </Button>
                )}
                {onDelete && (
                  <Tooltip title="Xóa yêu cầu">
                    <span>
                      <IconButton
                        size="small"
                        color="error"
                        disabled={busy}
                        onClick={() => onDelete(row)}
                        sx={{
                          border: "1px solid #fecaca",
                          borderRadius: "8px",
                          p: 0.5,
                        }}
                      >
                        <DeleteOutlineRounded fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                )}
              </Stack>
            );
          },
        });
      }

      base.push(
        {
          field: "fullname",
          headerName: i18n.t("page.manage-request.table.fullname"),
          width: 160,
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
          width: 200,
        },
        {
          field: "phone",
          headerName: i18n.t("page.manage-request.table.phone"),
          width: 130,
        },
        {
          field: "unit",
          headerName: i18n.t("page.manage-request.table.unit"),
          width: 220,
        },
        {
          field: "createdAtDate",
          headerName: i18n.t("page.manage-request.table.created-at"),
          width: 170,
        },
        {
          field: "approvedAtDate",
          headerName: i18n.t("page.manage-request.table.approved-at"),
          width: 170,
        },
        {
          field: "approvedByName",
          headerName: i18n.t("page.manage-request.table.approved-by"),
          width: 150,
        }
      );

      return base;
    }, [actionLoadingId, onApprove, onDelete]);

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
              Yêu cầu đăng ký tài khoản
            </Typography>
            <Chip
              label={`${filtered.length} yêu cầu`}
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
            columns={columns}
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
  }
);

export default AccountRequestTable;
