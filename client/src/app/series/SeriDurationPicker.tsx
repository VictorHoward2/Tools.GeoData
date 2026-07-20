import {
  Box,
  Button,
  Divider,
  IconButton,
  IconButtonProps,
  Popover,
  Stack,
  Tooltip,
} from "@mui/material";
import {
  DateTimePicker,
  LocalizationProvider,
  TimeIcon,
} from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs, { Dayjs } from "dayjs";
import { forwardRef, useState } from "react";
import { useTranslation } from "react-i18next";

export interface ISeriDurationPicked {
  from: number | null;
  to: number | null;
}

interface IProps extends IconButtonProps {
  duration: ISeriDurationPicked;
  onChanged?: (picked: ISeriDurationPicked) => void;
}

const SeiDurationPicker = forwardRef<HTMLButtonElement, IProps>(
  (props, ref) => {
    const { duration, onChanged, ...rest } = props;
    const [from, setFrom] = useState<Dayjs | null>(
      duration.from ? dayjs(new Date(duration.from)) : null
    );
    const [to, setTo] = useState<Dayjs | null>(
      duration.to ? dayjs(new Date(duration.to)) : null
    );

    const { t } = useTranslation();
    const [error, setError] = useState<string>("");

    const handleClose = () => {
      setAnchorEl(null);
    };

    const handleOpen = (event: React.MouseEvent<HTMLButtonElement>) => {
      setFrom(duration.from ? dayjs(new Date(duration.from)) : null);
      setTo(duration.to ? dayjs(new Date(duration.to)) : null);
      setError("");
      setAnchorEl(event.currentTarget);
    };

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (anchorEl != null) {
        handleClose();
      } else {
        handleOpen(event);
      }
    };

    const validate = () => {
      if (from != null && to != null) {
        return from.isBefore(to);
      }
      return true;
    };

    const apply = () => {
      if (validate()) {
        onChanged &&
          onChanged({
            from: from ? from.toDate().getTime() : null,
            to: to ? to.toDate().getTime() : null,
          });
        handleClose();
      } else {
        setError(t("error.validate.from-large-than-to"));
      }
    };

    const reset = () => {
      setFrom(duration.from ? dayjs(new Date(duration.from)) : null);
      setTo(duration.to ? dayjs(new Date(duration.to)) : null);
    };

    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
    const open = Boolean(anchorEl);
    const id = open ? "simple-popover" : undefined;

    return (
      <>
        <Tooltip title={t("page.seri-data-viewer.duration-picker.tooltip")}>
          <IconButton ref={ref} {...rest} onClick={handleClick}>
            <TimeIcon />
          </IconButton>
        </Tooltip>

        <Popover
          id={id}
          open={open}
          anchorEl={anchorEl}
          onClose={handleClose}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "center",
          }}
        >
          <Stack direction={"column"} sx={{ p: 1 }}>
            <Box component={"h3"}>
              {t("page.seri-data-viewer.duration-picker.title")}
            </Box>
            <Divider />
            <Box>
              <Stack direction={"row"} sx={{ my: 1 }} gap={1}>
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                  <DateTimePicker
                    label={t("page.seri-data-viewer.duration-picker.from")}
                    value={from}
                    onChange={(newValue) => newValue && setFrom(newValue)}
                    ampm={false}
                    format="YYYY/MM/DD HH:mm"
                  />
                  <DateTimePicker
                    label={t("page.seri-data-viewer.duration-picker.to")}
                    value={to}
                    onChange={(newValue) => newValue && setTo(newValue)}
                    ampm={false}
                    format="YYYY/MM/DD HH:mm"
                  />
                </LocalizationProvider>
              </Stack>
              {error && <p style={{ color: "red" }}>{error}</p>}
            </Box>
            <Divider />
            <Stack direction={"row"} sx={{ justifyContent: "end" }}>
              <Button onClick={handleClose}>{t("common.button.close")}</Button>
              <Button onClick={reset}>{t("common.button.reset")}</Button>
              <Button onClick={apply} variant="contained">
                {t("common.button.apply")}
              </Button>
            </Stack>
          </Stack>
        </Popover>
      </>
    );
  }
);

export default SeiDurationPicker;
