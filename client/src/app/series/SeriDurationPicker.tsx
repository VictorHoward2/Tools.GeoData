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
import { format } from "date-fns";
import dayjs, { Dayjs } from "dayjs";
import { forwardRef, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { EDateFormat } from "../../data";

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

    const { t } = useTranslation();

    const [from, setFrom] = useState<Dayjs | null>(
      duration.from ? dayjs(new Date(duration.from)) : null
    );
    const [to, setTo] = useState<Dayjs | null>(
      duration.to ? dayjs(new Date(duration.to)) : null
    );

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
        setError(t("error.validation.from-large-than-to"));
      }
    };

    const reset = () => {
      setFrom(duration.from ? dayjs(new Date(duration.from)) : null);
      setTo(duration.to ? dayjs(new Date(duration.to)) : null);
    };

    const applyPreset = (picked: ISeriDurationPicked) => {
      setFrom(picked.from ? dayjs(new Date(picked.from)) : null);
      setTo(picked.to ? dayjs(new Date(picked.to)) : null);
      setError("");
      onChanged && onChanged(picked);
      handleClose();
    };

    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
    const open = Boolean(anchorEl);
    const id = open ? "simple-popover" : undefined;

    const tooltipText = useMemo(() => {
      let text = t("common.other.duration") + " ";
      if (duration.from != null) {
        text += format(new Date(duration.from), EDateFormat.FULL_DATE);
      } else {
        text += "Tất cả";
      }
      text += " - ";
      if (duration.to != null) {
        text += format(new Date(duration.to), EDateFormat.FULL_DATE);
      } else {
        text += t("common.other.now");
      }
      return text;
    }, [duration.from, duration.to, t]);

    return (
      <>
        <Tooltip
          title={tooltipText}
          arrow
          PopperProps={{
            style: { zIndex: 1200 }, // Behind dialog
          }}
          placement="bottom"
        >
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
          <Stack direction={"column"} sx={{ p: 1.5, maxWidth: "calc(100vw - 24px)" }}>
            <Box component={"h3"} sx={{ my: 0.5 }}>
              {t("page.seri-data-viewer.duration-picker.title")}
            </Box>
            <Stack direction={"row"} gap={0.75} sx={{ flexWrap: "wrap", my: 1 }}>
              <Button
                size="small"
                variant="outlined"
                onClick={() =>
                  applyPreset({
                    from: Date.now() - 24 * 60 * 60 * 1000,
                    to: null,
                  })
                }
              >
                24h
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() =>
                  applyPreset({
                    from: Date.now() - 7 * 24 * 60 * 60 * 1000,
                    to: null,
                  })
                }
              >
                7 ngày
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() =>
                  applyPreset({
                    from: Date.now() - 30 * 24 * 60 * 60 * 1000,
                    to: null,
                  })
                }
              >
                30 ngày
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="secondary"
                onClick={() => applyPreset({ from: null, to: null })}
              >
                Tất cả
              </Button>
            </Stack>
            <Divider />
            <Box>
              <Stack direction={["column", "row"]} sx={{ my: 1.5 }} gap={1.5}>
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
              <Box sx={{ minHeight: "24px" }}>
                {error && <p style={{ color: "red", margin: 0 }}>{error}</p>}
              </Box>
            </Box>
            <Divider />
            <Stack direction={"row"} sx={{ justifyContent: "end", pt: 1 }} gap={0.5}>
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
