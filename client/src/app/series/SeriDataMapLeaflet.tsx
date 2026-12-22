import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useState,
} from "react";
import { Box, Chip, Stack } from "@mui/material";
import { ICoordinates } from "../../api/data";
import { ISeriDataRow } from "./SeriDataTable";
import SeriDataInfo from "../common/SeriDataInfo";
import { PushPin } from "@mui/icons-material";
import "./leaflet-config";
import {
  ESeriDataMapDisplayTarget,
  ISeriDataMapProps,
  ISeriDataMapRef,
} from "./map-config";
import { useTranslation } from "react-i18next";

const defaultCenter: ICoordinates = {
  lat: 21.0285,
  lng: 105.8542,
};

const ChangeMapView = ({ center }: { center: ICoordinates }) => {
  const map = useMap();
  map.setView(center, 16);
  return null;
};

const SeriDataMapLeaflet = forwardRef<ISeriDataMapRef, ISeriDataMapProps>(
  ({ seri, latestData }, ref) => {
    const { t } = useTranslation();

    const [center, setCenter] = useState<ICoordinates>(defaultCenter);
    const [selectedData, setSelectedData] = useState<ISeriDataRow | null>(null);
    const [targetMode, setTargetMode] = useState<ESeriDataMapDisplayTarget>(
      ESeriDataMapDisplayTarget.LATEST_DATA
    );
    const [markerOpen, setMarkerOpen] = useState<boolean>(true);

    const displayData = useMemo(() => {
      return targetMode === ESeriDataMapDisplayTarget.SELECTED_DATA
        ? selectedData
        : latestData;
    }, [targetMode, selectedData, latestData]);

    const isValidData =
      seri &&
      displayData &&
      displayData.latitude != null &&
      displayData.longitude != null;

    const updateViewModeByData = useCallback((data: ISeriDataRow | null) => {
      if (data?.latitude && data?.longitude) {
        setCenter({ lat: data.latitude, lng: data.longitude });
        setMarkerOpen(true);
      }
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        setCenterData: (data) => {
          setSelectedData(data);
          if (data) {
            setTargetMode(ESeriDataMapDisplayTarget.SELECTED_DATA);
            updateViewModeByData(data);
          } else {
            setTargetMode(ESeriDataMapDisplayTarget.LATEST_DATA);
            updateViewModeByData(latestData);
          }
        },
      }),
      [latestData, updateViewModeByData]
    );

    const changeTargetMode = (mode: ESeriDataMapDisplayTarget) => {
      setTargetMode(mode);
      updateViewModeByData(
        mode === ESeriDataMapDisplayTarget.LATEST_DATA
          ? latestData
          : selectedData
      );
    };

    return (
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
        ref={ref}
      >
        <Stack
          sx={{ position: "absolute", left: 0, top: 0, p: 1, zIndex: 1000 }}
          gap={1}
          direction={"row"}
        >
          {targetMode === ESeriDataMapDisplayTarget.LATEST_DATA && (
            <Chip
              label={t("page.seri-data-viewer.map-component.latest-data")}
              icon={<PushPin color="secondary" />}
              onClick={() =>
                changeTargetMode(ESeriDataMapDisplayTarget.SELECTED_DATA)
              }
              sx={{
                cursor: "pointer",
                backgroundColor: "#ffcc80",
                color: "#d84315",
                "&:hover": {
                  backgroundColor: "#ffa726",
                },
              }}
            />
          )}
          {targetMode === ESeriDataMapDisplayTarget.SELECTED_DATA && (
            <Chip
              label={t("page.seri-data-viewer.map-component.selected-data")}
              icon={<PushPin color="primary" />}
              onClick={() =>
                changeTargetMode(ESeriDataMapDisplayTarget.LATEST_DATA)
              }
              sx={{
                cursor: "pointer",
                backgroundColor: "#ffcc80",
                color: "#d84315",
                "&:hover": {
                  backgroundColor: "#ffa726",
                },
              }}
            />
          )}
        </Stack>

        <MapContainer
          center={center}
          zoom={16}
          style={{ width: "100%", height: "100%" }}
          scrollWheelZoom={true}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
          />
          <ChangeMapView center={center} />
          {isValidData && (
            <Marker
              position={[displayData!.latitude!, displayData!.longitude!]}
              eventHandlers={{
                click: () => setMarkerOpen(!markerOpen),
              }}
            >
              {markerOpen && (
                <Popup
                  position={[displayData!.latitude!, displayData!.longitude!]}
                  eventHandlers={{
                    remove: () => setMarkerOpen(false),
                  }}
                >
                  <SeriDataInfo seri={seri} data={displayData!} />
                </Popup>
              )}
            </Marker>
          )}
        </MapContainer>
      </Box>
    );
  }
);

export default SeriDataMapLeaflet;
