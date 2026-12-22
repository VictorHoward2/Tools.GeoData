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
import { ISeriExposedDetail } from "../../api/data";
import SharePageButton, {
  ISharePageButtonRef,
} from "../common/SharePageButton";
import { ENavigationPage, toSeriDataHeatmapParams } from "../navigate/validate";
import { ISeriDurationPicked } from "./SeriDurationPicker";
import {
  THeatMapDataProp,
  EHeatMapDuration,
  EHeatMapOperation,
} from "./useSeriHeatMapData";

interface IProps extends IconButtonProps {
  onGoToChart?: () => void;
  sharePageProps?: {
    series: ISeriExposedDetail[];
    selectedDuration: ISeriDurationPicked;
    prop: THeatMapDataProp;
    duration: EHeatMapDuration;
    operation: EHeatMapOperation;
  };
}

const SeriDataHeatMapViewerUtils = forwardRef<HTMLButtonElement, IProps>(
  (props, ref) => {
    const { onGoToChart, sharePageProps, ...rest } = props;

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

    const shareButtonRef = useRef<ISharePageButtonRef | null>(null);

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
                handleClose();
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
                    target={ENavigationPage.SERI_DATA_HEATMAP}
                    params={toSeriDataHeatmapParams(
                      sharePageProps.series,
                      sharePageProps.selectedDuration,
                      sharePageProps.prop,
                      sharePageProps.duration,
                      sharePageProps.operation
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

export default SeriDataHeatMapViewerUtils;
