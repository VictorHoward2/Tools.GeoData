import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControlLabel,
  Checkbox,
  Stack,
  IconButton,
  Box,
} from "@mui/material";
import { ISeriExposedDetail, IUserExposedSimple } from "../../../api/data";
import { fetcher } from "../../../api";
import { useTranslation } from "react-i18next";
import { EUserRole } from "../../../data";
import SeriTable, { ISeriTableRow } from "../manage-seri/SeriTable";
import SeriSearch from "../../common/SeriSearch";
import { GridRowSelectionModel } from "@mui/x-data-grid";
import { Delete } from "@mui/icons-material";

interface IProps {
  onUpdated?: (user: IUserExposedSimple, isUpdated: boolean) => void;
}

export interface IManageSeriesDialogRef {
  openDialog: (user: IUserExposedSimple) => void;
}

const ManageSeriesDialog = forwardRef<IManageSeriesDialogRef, IProps>(
  ({ onUpdated }, ref) => {
    const [open, setOpen] = useState(false);
    const [checked, setChecked] = useState<boolean>(false);
    const userRef = useRef<IUserExposedSimple | null>(null);
    const [series, setSeries] = useState<ISeriExposedDetail[]>([]);
    const [selectedRow, setSelectedRow] = useState<ISeriTableRow | null>(null);

    const { t } = useTranslation();

    const handleClose = () => {
      setOpen(false);
      setSeries([]);
      setSelectedRow(null);
    };

    useImperativeHandle(ref, () => ({
      openDialog: (user: IUserExposedSimple) => {
        userRef.current = user;
        setChecked(user.allowAllSeries || user.role === EUserRole.ADMIN);
        setOpen(true);
        fetcher.getUserSeries(user._id).then((data) => {
          setSeries(
            data.map(
              (d): ISeriExposedDetail => ({
                ...d,
                createdBy: null,
                updatedBy: null,
              })
            )
          );
        });
      },
    }));

    const updateSeries = async () => {
      const user = userRef.current;
      if (user == null) return;
      const updated = await fetcher.changeUserInfo(user._id, {
        allowAllSeries: checked,
        series: series.map((s) => s._id),
      });
      onUpdated && onUpdated(updated, true);
      handleClose();
    };

    const onSelectedSeriChanged = (value: ISeriExposedDetail | null) => {
      if (value != null) {
        const detail = value as ISeriExposedDetail;
        if (!series.find((s) => s._id === detail._id)) {
          setSeries([detail, ...series]);
        }
      }
    };

    const onSelectedDataChange = (rows: GridRowSelectionModel) => {
      if (rows.length > 0) {
        const first = rows[0];
        const data = series.find((s) => s._id === first);
        if (data) {
          setSelectedRow(data as ISeriTableRow);
        }
      }
    };

    const removeSeri = () => {
      if (selectedRow == null) return;
      setSeries(series.filter((s) => s._id !== selectedRow._id));
      setSelectedRow(null);
    };

    return (
      <Dialog open={open} onClose={handleClose} fullWidth>
        <DialogTitle>{t("page.manage-user.series-dialog.title")}</DialogTitle>
        <DialogContent
          sx={{
            height: "400px",
            maxHeight: "80vh",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <Stack direction={"row"}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={checked}
                  onChange={(event) => setChecked(event.target.checked)}
                />
              }
              label={t("page.manage-user.series-dialog.access-all")}
            />
            <IconButton
              sx={{ marginLeft: "auto" }}
              size="small"
              color="error"
              disabled={!selectedRow || checked}
              onClick={removeSeri}
            >
              <Delete />
              {t("common.button.remove")}
            </IconButton>
          </Stack>
          <SeriSearch onChange={onSelectedSeriChanged} disabled={checked} />
          <Box sx={{ flex: 1, height: 0, position: "relative" }}>
            <SeriTable
              series={series}
              hideColumns={["createdByName", "updatedByName"]}
              onRowSelectionModelChange={onSelectedDataChange}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="secondary">
            {t("common.button.close")}
          </Button>
          <Button onClick={updateSeries} color="primary" variant="contained">
            {t("common.button.update")}
          </Button>
        </DialogActions>
      </Dialog>
    );
  }
);

export default ManageSeriesDialog;
