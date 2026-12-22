import { Box, Chip, Stack } from "@mui/material";
import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import Map, { MapRef, Marker, Popup } from "react-map-gl/mapbox";
import { ICoordinates } from "../../api/data";
import { ISeriDataRow } from "./SeriDataTable";
import SeriDataInfo from "../common/SeriDataInfo";
import { PushPin, WarningAmberRounded } from "@mui/icons-material";
import {
  ESeriDataMapDisplayTarget,
  ISeriDataMapProps,
  ISeriDataMapRef,
} from "./map-config";
import { useTranslation } from "react-i18next";
import { MAP_BOX_ACCESS_TOKEN } from "../../env";
import "mapbox-gl/dist/mapbox-gl.css";

const SeriDataMapBoxMap = forwardRef<ISeriDataMapRef, ISeriDataMapProps>(
  ({ seri, latestData }, ref) => {
    const { t } = useTranslation();

    const mapRef = useRef<MapRef | null>(null);
    const [center, setCenter] = useState<ICoordinates>({
      lat: 21.0285,
      lng: 105.8542,
    });

    const [selectedData, setSelectedData] = useState<ISeriDataRow | null>(null);
    const [targetMode, setTargetMode] = useState<ESeriDataMapDisplayTarget>(
      ESeriDataMapDisplayTarget.LATEST_DATA
    );

    const displayData = useMemo(() => {
      switch (targetMode) {
        case ESeriDataMapDisplayTarget.SELECTED_DATA:
          return selectedData;
        case ESeriDataMapDisplayTarget.LATEST_DATA:
          return latestData;
      }
    }, [targetMode, selectedData, latestData]);

    const [markerOpen, setMarkerOpen] = useState(true);
    const hasValidCoords = (data?: ISeriDataRow | null) =>
      Boolean(
        data &&
          data.latitude != null &&
          data.longitude != null &&
          !(data.latitude === 0 && data.longitude === 0)
      );
    const isValidData = Boolean(seri && hasValidCoords(displayData));

    const updateViewModeByData = useCallback((data: ISeriDataRow | null) => {
      if (hasValidCoords(data) && data) {
        setCenter({ lat: data.latitude!, lng: data.longitude! });
        setMarkerOpen(true);
        const map = mapRef.current;
        if (map) {
          map.setCenter({
            lat: data.latitude!,
            lng: data.longitude!,
          });
        }
      }
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        setCenterData: (data) => {
          setSelectedData(data);
          if (data != null) {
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
          ".mapboxgl-popup-content": {
            width: "fit-content",
          },
        }}
        ref={ref}
      >
        <Stack
          sx={{ position: "absolute", left: 0, top: 0, p: 1, zIndex: 1 }}
          gap={1}
          direction="row"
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
                "&:hover": { backgroundColor: "#ffa726" },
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
                "&:hover": { backgroundColor: "#ffa726" },
              }}
            />
          )}
        </Stack>

        {seri && displayData && !hasValidCoords(displayData) && (
          <Chip
            icon={<WarningAmberRounded sx={{ fontSize: 16 }} />}
            label="Thiết bị chưa có tọa độ GPS hợp lệ"
            size="small"
            sx={{
              position: "absolute",
              left: "50%",
              bottom: 36,
              transform: "translateX(-50%)",
              zIndex: 2,
              backgroundColor: "rgba(255, 251, 235, 0.96)",
              color: "#92400e",
              border: "1px solid #fcd34d",
              fontWeight: 600,
              boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
              "& .MuiChip-icon": { color: "#d97706" },
            }}
          />
        )}

        <Map
          ref={mapRef}
          initialViewState={{
            longitude: center.lng,
            latitude: center.lat,
            zoom: 5,
          }}
          style={{ width: "100%", height: "100%" }}
          mapStyle="mapbox://styles/mapbox/streets-v11"
          mapboxAccessToken={MAP_BOX_ACCESS_TOKEN}
        >
          {isValidData && seri && displayData && (
            <>
              <Marker
                longitude={displayData.longitude!}
                latitude={displayData.latitude!}
                anchor="bottom"
                onClick={() => setMarkerOpen(!markerOpen)}
              ></Marker>
              {markerOpen && (
                <Popup
                  longitude={displayData.longitude!}
                  latitude={displayData.latitude!}
                  onClose={() => setMarkerOpen(false)}
                  closeOnClick={false}
                  anchor="bottom"
                  focusAfterOpen={false}
                  offset={[0, -60]}
                >
                  <SeriDataInfo seri={seri} data={displayData} />
                </Popup>
              )}
            </>
          )}
        </Map>
      </Box>
    );
  }
);

export default SeriDataMapBoxMap;
