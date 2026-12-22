import { useMemo, useState } from "react";
import { IDataRow, IFilterConditionDef } from "../../../data/table-filter";
import TableFilerContainer, {
  ITableFilterColumnDef,
} from "./TableFilterContainer";
import {
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  Popover,
  Stack,
  SxProps,
  Theme,
  Tooltip,
} from "@mui/material";
import React from "react";
import {
  BlurOffOutlined,
  BlurOnOutlined,
  ClearAllOutlined,
  FilterListOutlined,
  HistoryOutlined,
} from "@mui/icons-material";
import { useTranslation } from "react-i18next";

interface IProps<Data extends IDataRow> {
  columns: ITableFilterColumnDef<Data>[];
  onChanged: (conditions: IFilterConditionDef<Data>[]) => void;
  conditions?: IFilterConditionDef<Data>[];
  sx?: SxProps<Theme>;
}

export default function TableFilterButton<Data extends IDataRow>({
  columns,
  conditions: defConditions,
  onChanged,
  sx,
}: IProps<Data>) {
  const { t } = useTranslation();
  const [conditions, setConditions] = useState<IFilterConditionDef<Data>[]>(
    defConditions ? JSON.parse(JSON.stringify(defConditions)) : []
  );

  const [anchorEl, setAnchorEl] = React.useState<HTMLButtonElement | null>(
    null
  );

  const activeCount = useMemo(() => {
    let c = 0;
    defConditions?.forEach((def) => {
      if (!def.disabled) {
        ++c;
      }
    });
    return c;
  }, [defConditions]);

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleOpen = (event: React.MouseEvent<HTMLButtonElement>) => {
    setConditions(
      defConditions ? JSON.parse(JSON.stringify(defConditions)) : []
    );
    setAnchorEl(event.currentTarget);
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (anchorEl != null) {
      handleClose();
    } else {
      handleOpen(event);
    }
  };

  const open = Boolean(anchorEl);
  const id = open ? "simple-popover" : undefined;

  const reset = () => {
    setConditions(
      defConditions ? JSON.parse(JSON.stringify(defConditions)) : []
    );
  };
  const clear = () => {
    setConditions([]);
  };

  const doDisable = (condition: IFilterConditionDef<any>, value: boolean) => {
    condition.disabled = value;
    if (condition.conditions) {
      condition.conditions.forEach((condition) => doDisable(condition, value));
    }
  };
  const disableAll = () => {
    conditions.forEach((condition) => doDisable(condition, true));
    setConditions([...conditions]);
  };

  const activeAll = () => {
    conditions.forEach((condition) => doDisable(condition, false));
    setConditions([...conditions]);
  };

  const apply = () => {
    onChanged && onChanged([...conditions]);
    handleClose();
  };

  return (
    <>
      <Box
        sx={{
          position: "absolute",
          top: "6px",
          right: "12px",
          zIndex: 1,
          backgroundColor: "whitesmoke",
          borderRadius: "50%",
          padding: 0.5,
          opacity: open ? 1 : 0.5,
          transition: "opacity 0.3s",
          "&:hover": {
            opacity: 1,
          },
          ...sx,
        }}
        boxShadow={1}
      >
        <Tooltip title="Lọc">
          <Badge badgeContent={activeCount} color="secondary" showZero>
            <IconButton onClick={handleClick} color="success">
              <FilterListOutlined />
            </IconButton>
          </Badge>
        </Tooltip>
      </Box>

      <Popover
        id={id}
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <Stack direction={"column"} sx={{ maxHeight: "60vh", p: 1 }}>
          <Stack direction={"row"} sx={{ justifyContent: "end" }}>
            <Button
              color="secondary"
              startIcon={<HistoryOutlined />}
              onClick={reset}
            >
              {t("common.button.reset")}
            </Button>
            <Button
              color="error"
              startIcon={<ClearAllOutlined />}
              onClick={clear}
            >
              {t("common.button.clear")}
            </Button>
            <Button
              color="inherit"
              startIcon={<BlurOffOutlined />}
              onClick={disableAll}
            >
              {t("common.button.disable-all")}
            </Button>
            <Button
              color="info"
              startIcon={<BlurOnOutlined />}
              onClick={activeAll}
            >
              {t("common.button.active-all")}
            </Button>
          </Stack>
          <Divider />
          <Box sx={{ flex: 1, overflowY: "auto", my: 1 }}>
            <TableFilerContainer
              columns={columns}
              conditions={conditions}
              onChanged={(conditions) => setConditions([...conditions])}
            />
          </Box>
          <Divider />
          <Stack direction={"row"} sx={{ justifyContent: "end", mt: 1 }}>
            <Button onClick={handleClose}>{t("common.button.close")}</Button>
            <Button color="secondary" variant="contained" onClick={apply}>
              {t("common.button.apply")}
            </Button>
          </Stack>
        </Stack>
      </Popover>
    </>
  );
}
