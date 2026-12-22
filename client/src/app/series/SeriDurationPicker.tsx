import {
  Box,
  Button,
  Divider,
  IconButton,
  IconButtonProps,
  Popover,
  Stack,
  Tooltip,
  useMediaQuery,
  useTheme,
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

    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
    const open = Boolean(anchorEl);
    const id = open ? "simple-popover" : undefined;

    const theme = useTheme();
    const isSmallScreen = useMediaQuery(theme.breakpoints.down(900));

    const tooltipText = useMemo(() => {
      let text = t("common.other.duration") + " ";
      if (from != null) {
        text += format(from.toDate(), EDateFormat.FULL_DATE);
      }
      text += " - ";
      if (to != null) {
        text += format(to.toDate(), EDateFormat.FULL_DATE);
      } else {
        text += t("common.other.now");
      }
      return text;
    }, [from, t, to]);

    return (
      <>
        <Tooltip
          title={tooltipText}
          arrow
          open={isSmallScreen && !open}
          PopperProps={{
            style: { zIndex: 1200 }, // Behind dialog
            modifiers: [
              {
                name: "offset",
                options: {
                  offset: [0, -15],
                },
              },
            ],
          }}
          placement={isSmallScreen ? "top" : "bottom"}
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
              <Box sx={{ height: "30px", pt: "5px" }}>
                {error && <p style={{ color: "red", margin: 0 }}>{error}</p>}
              </Box>
            </Box>
            <Divider />
            <Stack direction={"row"} sx={{ justifyContent: "end", pt: 1 }}>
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
