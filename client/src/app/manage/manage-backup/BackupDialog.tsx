import { forwardRef, useImperativeHandle, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  Box,
  FormControlLabel,
  Checkbox,
} from "@mui/material";
import { IBackupExposedSimple } from "../../../api/data";
import { useTranslation } from "react-i18next";
import { EBackupCategory, EDateFormat } from "../../../data/constant";
import { DateTimePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { Dayjs } from "dayjs";
import { fetcher } from "../../../api";
import { format } from "date-fns";

const roundToDay = (date: Dayjs) => date.startOf("day");
const roundToMinute = (date: Dayjs) => date.startOf("minute");

interface IProps {
  onUpdated?: (backups: IBackupExposedSimple[]) => void;
}

export interface IBackupDialogRef {
  openDialog: () => void;
}

const BackDialog = forwardRef<IBackupDialogRef, IProps>(
  ({ onUpdated }, ref) => {
    const { t } = useTranslation();

    const [open, setOpen] = useState(false);

    const [category, setCategory] = useState<number>(EBackupCategory.SERI_DATA);
    const [date, setDate] = useState<Dayjs | null>(null);
    const [runDate, setRunDate] = useState<Dayjs | null>(null);
    const [runNow, setRunNow] = useState<boolean>(false);

    const [error, setError] = useState<string>();

    useImperativeHandle(ref, () => ({
      openDialog: () => {
        setCategory(EBackupCategory.SERI_DATA);
        setDate(null);
        setRunDate(null);
        setOpen(true);
      },
    }));

    const handleClose = () => {
      setOpen(false);
    };

    const handleCreateBackup = () => {
      if (date == null) {
        setError(t("error.validation.empty-backup-date"));
        return;
      }

      if (category === 0) {
        setError(t("error.validation.empty-backup-category"));
        return;
      }

      if (!runNow && runDate == null) {
        setError(t("error.validation.empty-backup-run-date"));
        return;
      }

      const reqDate = format(date.toDate(), EDateFormat.YEAR_MONTH_DAY);
      const reqRunDate = format(
        runDate ? runDate.toDate() : new Date(),
        EDateFormat.FULL_DATE
      );
      fetcher
        .createBackup({
          category: category,
          date: reqDate,
          runDate: reqRunDate,
          isRunNow: runNow,
        })
        .then((data) => {
          onUpdated && onUpdated(data);
          setOpen(false);
        });
    };

    const handleCategoryChanged = (
      category: EBackupCategory,
      value: boolean
    ) => {
      if (value) {
        setCategory((val) => val | category);
      } else {
        setCategory((val) => val - (val & category));
      }
    };

    return (
      <Dialog open={open} onClose={handleClose} fullWidth>
        <DialogTitle>{t("page.manage-backup.backup-dialog.title")}</DialogTitle>
        <DialogContent>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Stack>
              {/* Date */}
              <Stack>
                <Box component={"h3"}>
                  {t("page.manage-backup.backup-dialog.date")}
                </Box>
                <DateTimePicker
                  label={t("page.manage-backup.backup-dialog.date")}
                  value={date}
                  onChange={(newValue) =>
                    newValue && setDate(roundToDay(newValue))
                  }
                  ampm={false}
                  format="YYYY/MM/DD"
                />
              </Stack>
              {/* Run Date */}
              <Stack>
                <Box component={"h3"}>
                  {t("page.manage-backup.backup-dialog.run-date")}
                </Box>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={runNow}
                      onChange={(event) => setRunNow(event.target.checked)}
                    />
                  }
                  label={t("page.manage-backup.backup-dialog.run-now")}
                />
                {!runNow && (
                  <DateTimePicker
                    label={t("page.manage-backup.backup-dialog.run-date")}
                    value={runDate}
                    onChange={(newValue) =>
                      newValue && setRunDate(roundToMinute(newValue))
                    }
                    ampm={false}
                    format="YYYY/MM/DD HH:mm"
                  />
                )}
              </Stack>

              {/* Category */}
              <Stack>
                <Box component={"h3"}>
                  {t("page.manage-backup.backup-dialog.category")}
                </Box>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={!!(category & EBackupCategory.SERI)}
                      onChange={(event) =>
                        handleCategoryChanged(
                          EBackupCategory.SERI,
                          event.target.checked
                        )
                      }
                    />
                  }
                  label={t("common.constant.backup-category.seri")}
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={!!(category & EBackupCategory.SERI_DATA)}
                      onChange={(event) =>
                        handleCategoryChanged(
                          EBackupCategory.SERI_DATA,
                          event.target.checked
                        )
                      }
                    />
                  }
                  label={t("common.constant.backup-category.seri-data")}
                />
              </Stack>
              {error && <p style={{ color: "red" }}>{error}</p>}
            </Stack>
          </LocalizationProvider>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="secondary">
            {t("common.button.close")}
          </Button>
          <Button
            onClick={handleCreateBackup}
            color="primary"
            variant="contained"
            disabled={!date || !category}
          >
            {t("common.button.register")}
          </Button>
        </DialogActions>
      </Dialog>
    );
  }
);

export default BackDialog;
