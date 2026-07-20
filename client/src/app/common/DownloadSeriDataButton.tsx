import { forwardRef, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  IconButtonProps,
  Tooltip,
} from "@mui/material";
import { useTranslation } from "react-i18next";
import dayjs, { Dayjs } from "dayjs";
import { DateTimePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { Download } from "@mui/icons-material";
import "dayjs/locale/vi";
import { fetcher } from "../../api";
import { ISeriDataExposed } from "../../api/data";
import Papa from "papaparse";
import { format } from "date-fns";
import { EDateFormat } from "../../data";
import i18n from "../../config/i18n";

const roundToMinute = (date: Dayjs) => date.startOf("minute");

const fields = [
  { value: "seri", label: i18n.t("common.data.seri-data.seri") },
  { value: "time", label: i18n.t("common.data.seri-data.time") },
  { value: "mode", label: i18n.t("common.data.seri-data.mode") },
  {
    value: "longitude",
    label: i18n.t("common.data.seri-data.longitude"),
  },
  {
    value: "latitude",
    label: i18n.t("common.data.seri-data.latitude"),
  },
  {
    value: "actAlpha",
    label: i18n.t("common.data.seri-data.actAlpha"),
  },
  {
    value: "actBeta",
    label: i18n.t("common.data.seri-data.actBeta"),
  },
  {
    value: "actGamma",
    label: i18n.t("common.data.seri-data.actGamma"),
  },
  {
    value: "draDose",
    label: i18n.t("common.data.seri-data.draDose"),
  },
  {
    value: "draDoseRate",
    label: i18n.t("common.data.seri-data.draDoseRate"),
  },
  {
    value: "neutron",
    label: i18n.t("common.data.seri-data.neutron"),
  },
] as const;

const downloadCSV = (data: ISeriDataExposed[], seriValue: string) => {
  let csv = Papa.unparse(
    {
      data: data.map((d) => ({
        ...d,
        time: format(new Date(d.time), EDateFormat.FULL_DATE),
      })),
      fields: [
        "seri",
        "time",
        "mode",
        "longitude",
        "latitude",
        "actAlpha",
        "actBeta",
        "actGamma",
        "draDose",
        "draDoseRate",
        "neutron",
      ],
    },
    {
      delimiter: ",",
      header: false,
      quotes: true,
    }
  );
  csv = "\uFEFF" + fields.map((f) => `"${f.label}"`).join(",") + "\n" + csv;

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `seri-data_${seriValue}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

interface IProps extends IconButtonProps {
  seriValue?: string | null;
}

const DownloadSeriDataButton = forwardRef<HTMLButtonElement, IProps>(
  (props, ref) => {
    const { seriValue, ...rest } = props;

    const [open, setOpen] = useState(false);
    const { t } = useTranslation();
    const [from, setFrom] = useState<Dayjs>(
      roundToMinute(dayjs().startOf("day"))
    );
    const [to, setTo] = useState<Dayjs>(roundToMinute(dayjs().endOf("day")));
    const [error, setError] = useState<string>("");

    const handleConfirm = () => {
      if (seriValue == null) return;

      if (from.isBefore(to)) {
        setOpen(false);
        fetcher
          .getSeriDataList(seriValue, {
            from: from.toDate().getTime(),
            to: to.toDate().getTime(),
            seri: seriValue,
            skip: 0,
            limit: Number.MAX_SAFE_INTEGER,
          })
          .then((data) => {
            setOpen(false);
            downloadCSV(data, seriValue);
          });
      } else {
        setError(t("error.validate.from-large-than-to"));
      }
    };

    const openDialog = () => {
      setFrom(roundToMinute(dayjs().startOf("day")));
      setTo(roundToMinute(dayjs().endOf("day")));
      setError("");
      setOpen(true);
    };

    return (
      <>
        <Tooltip title="Tải xuống dữ liệu thiết bị">
          <IconButton ref={ref} {...rest} onClick={openDialog}>
            <Download />
          </IconButton>
        </Tooltip>
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <Dialog open={open} onClose={() => setOpen(false)}>
            <DialogTitle>Chọn khoảng thời gian</DialogTitle>
            <DialogContent
              sx={{
                "&.MuiDialogContent-root": {
                  paddingTop: "12px",
                },
              }}
            >
              <DateTimePicker
                label="From"
                value={from}
                onChange={(newValue) =>
                  newValue && setFrom(roundToMinute(newValue))
                }
                ampm={false}
                format="YYYY/MM/DD HH:mm"
              />
              <DateTimePicker
                label="To"
                value={to}
                onChange={(newValue) =>
                  newValue && setTo(roundToMinute(newValue))
                }
                ampm={false}
                format="YYYY/MM/DD HH:mm"
              />
              {error && <p style={{ color: "red" }}>{error}</p>}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpen(false)} color="secondary">
                Hủy
              </Button>
              <Button
                onClick={handleConfirm}
                color="primary"
                disabled={!seriValue}
                variant="contained"
              >
                Xác nhận
              </Button>
            </DialogActions>
          </Dialog>
        </LocalizationProvider>
      </>
    );
  }
);

export default DownloadSeriDataButton;
