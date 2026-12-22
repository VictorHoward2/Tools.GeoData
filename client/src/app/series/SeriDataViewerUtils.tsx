import {
  DatasetOutlined,
  MoreVertOutlined,
  ShowChartOutlined,
} from "@mui/icons-material";
import {
  IconButton,
  IconButtonProps,
  ListItemIcon,
  ListItemText,
  MenuItem,
  MenuList,
  Popover,
  Tooltip,
} from "@mui/material";
import { forwardRef, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import useDynamicScroll from "../common/useDynamicScroll";
import DownloadSeriDataButton, {
  IDownloadSeriDataButtonRef,
} from "../common/DownloadSeriDataButton";
import { ISeriExposedSimple } from "../../api/data";
import SharePageButton, {
  ISharePageButtonRef,
} from "../common/SharePageButton";
import { ENavigationPage, toSeriDataViewerParams } from "../navigate/validate";
import { ISeriDurationPicked } from "./SeriDurationPicker";
import { ETargetChartData } from "./data";

interface IProps extends IconButtonProps {
  onGoToChart?: () => void;
  downloadSeriDataProps?: {
    selectedSeri: ISeriExposedSimple | null;
    hasPermission: boolean;
  };
  sharePageProps?: {
    selectedSeri: ISeriExposedSimple | null;
    selectedDuration: ISeriDurationPicked;
    targetChartData: ETargetChartData;
  };
}

const SeriDataViewerUtils = forwardRef<HTMLButtonElement, IProps>(
  (props, ref) => {
    const { onGoToChart, downloadSeriDataProps, sharePageProps, ...rest } = props;

    const { t } = useTranslation();
    const scrollTo = useDynamicScroll();
    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);

    const handleClose = () => {
      setAnchorEl(null);
    };

    const handleOpen = (event: React.MouseEvent<HTMLButtonElement>) => {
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

    const downloadButtonRef = useRef<IDownloadSeriDataButtonRef | null>(null);
    const shareButtonRef = useRef<ISharePageButtonRef | null>(null);

    const openDownloadDataDialog = () => {
      downloadButtonRef.current?.openDialog();
    };

    return (
      <>
        <Tooltip title={t("page.seri-data-viewer.utils.tooltip")}>
          <IconButton ref={ref} {...rest} onClick={handleClick}>
            <MoreVertOutlined />
          </IconButton>
        </Tooltip>

        <Popover
          id={id}
          open={open}
          anchorEl={anchorEl}
          onClose={handleClose}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "right",
          }}
          keepMounted={true}
        >
          <MenuList>
            <MenuItem
              onClick={() => {
                scrollTo("#seri-table");
              }}
            >
              <ListItemIcon>
                <IconButton color="secondary">
                  <DatasetOutlined />
                </IconButton>
              </ListItemIcon>
              <ListItemText>
                {t("page.seri-data-viewer.utils.go-to-seri-table")}
              </ListItemText>
            </MenuItem>
            <MenuItem
              onClick={() => {
                handleClose();
                if (onGoToChart) {
                  onGoToChart();
                } else {
                  scrollTo("#seri-chart");
                }
              }}
            >
              <ListItemIcon>
                <IconButton color="primary">
                  <ShowChartOutlined />
                </IconButton>
              </ListItemIcon>
              <ListItemText>
                {t("page.seri-data-viewer.utils.go-to-seri-chart")}
              </ListItemText>
            </MenuItem>
            <MenuItem
              disabled={
                downloadSeriDataProps?.selectedSeri == null ||
                !downloadSeriDataProps?.hasPermission
              }
              onClick={() => {
                if (!open) return;
                handleClose();
                openDownloadDataDialog();
              }}
            >
              <ListItemIcon>
                <DownloadSeriDataButton
                  seriValue={downloadSeriDataProps?.selectedSeri?.value}
                  color="info"
                  hideTooltip={true}
                  ref={downloadButtonRef}
                />
              </ListItemIcon>
              <ListItemText>
                {t("page.seri-data-viewer.utils.download-seri-data")}
              </ListItemText>
            </MenuItem>
            {sharePageProps != null && (
              <MenuItem
                onClick={() => {
                  if (!open) return;
                  handleClose();
                  shareButtonRef.current?.copy();
                }}
              >
                <ListItemIcon>
                  <SharePageButton
                    target={ENavigationPage.SERI_DATA_VIEWER}
                    params={toSeriDataViewerParams(
                      sharePageProps.selectedSeri,
                      sharePageProps.selectedDuration,
                      sharePageProps.targetChartData
                    )}
                    color="success"
                    ref={shareButtonRef}
                  />
                </ListItemIcon>
                <ListItemText>
                  {t("page.seri-data-viewer.utils.share-page")}
                </ListItemText>
              </MenuItem>
            )}
          </MenuList>
        </Popover>
      </>
    );
  }
);

export default SeriDataViewerUtils;
