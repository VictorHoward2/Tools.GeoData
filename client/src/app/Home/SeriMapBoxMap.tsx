import {
  forwardRef,
  Fragment,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Box, Chip, Stack } from "@mui/material";
import { ISeriDataExposed } from "../../api/data";
import SeriDataInfo from "../common/SeriDataInfo";
import { LocationOffRounded, PushPin } from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import { ISeriMapProps, ISeriMapRef } from "./map-config";
import "mapbox-gl/dist/mapbox-gl.css";
import Map, { MapRef, Marker, Popup } from "react-map-gl/mapbox";
import { MAP_BOX_ACCESS_TOKEN } from "../../env";

const DEFAULT_CENTER = { lat: 21.0285, lng: 105.8542 };
const FOCUS_MIN_ZOOM = 11;

const hasValidCoords = (data?: ISeriDataExposed | null): boolean => {
  if (data == null || data.latitude == null || data.longitude == null) {
    return false;
  }
  const { latitude, longitude } = data;
  if (Number.isNaN(latitude) || Number.isNaN(longitude)) return false;
  if (latitude === 0 && longitude === 0) return false;
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
};

const SeriMapBoxMap = forwardRef<ISeriMapRef, ISeriMapProps>(
  ({ series, seriIdToData, latestId, onSelectSeri }, ref) => {
    const { t } = useTranslation();

    const mapRef = useRef<MapRef | null>(null);
    const [markerOpen, setMarkerOpen] = useState<string | null>(null);
    const [pin, setPin] = useState<boolean>(false);
    const [invalidGpsSeri, setInvalidGpsSeri] = useState<string | null>(null);

    const getSeriLabel = useCallback(
      (seriId: string) =>
        series.find((s) => s._id === seriId)?.value ?? seriId,
      [series]
    );

    const flyToData = useCallback((data: ISeriDataExposed) => {
      const map = mapRef.current;
      if (!map || !hasValidCoords(data)) return;
      map.flyTo({
        center: [data.longitude!, data.latitude!],
        zoom: Math.max(map.getZoom(), FOCUS_MIN_ZOOM),
        // Nudge target slightly below center so the top popup stays in view on smaller screens
        offset: [0, 80],
        duration: 700,
        essential: true,
      });
    }, []);

    const showMarker = useCallback(
      (data: ISeriDataExposed, force?: boolean) => {
        if (force || markerOpen == null) {
          if (hasValidCoords(data)) {
            setInvalidGpsSeri(null);
            setMarkerOpen(data.seri);
            flyToData(data);
          } else {
            setMarkerOpen(null);
            setInvalidGpsSeri(getSeriLabel(data.seri));
          }
          return;
        }

        // Do nothing if marker already shown or a seri is pinned
        if (data.seri === markerOpen || pin) return;

        const currentData = seriIdToData[markerOpen];
        if (
          currentData == null ||
          Date.now() - new Date(currentData.time).getTime() > 10000
        ) {
          if (hasValidCoords(data)) {
            setInvalidGpsSeri(null);
            setMarkerOpen(data.seri);
            flyToData(data);
          }
        }
      },
      [flyToData, getSeriLabel, markerOpen, pin, seriIdToData]
    );

    const unPin = useCallback(() => {
      setPin(false);
      if (!latestId) return;
      const data = seriIdToData[latestId];
      if (data == null) return;

      showMarker(data, true);
    }, [latestId, seriIdToData, showMarker]);

    useImperativeHandle(
      ref,
      () => ({
        setCenterData: (data, shouldPin) => {
          showMarker(data, true);
          if (shouldPin && hasValidCoords(data)) {
            setPin(true);
          } else if (shouldPin && !hasValidCoords(data)) {
            setPin(false);
          }
        },
        setPin: (shouldPin: boolean) => {
          if (shouldPin) {
            setPin(true);
          } else {
            unPin();
          }
        },
      }),
      [showMarker, unPin]
    );

    useEffect(() => {
      if (latestId == null) return;

      const data = seriIdToData[latestId];
      if (data == null) return;

      showMarker(data);
    }, [latestId, pin, seriIdToData, showMarker]);

    return (
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          overflow: "hidden",
          ".mapboxgl-popup": {
            maxWidth: "min(360px, calc(100vw - 24px)) !important",
          },
          ".mapboxgl-popup-content": {
            width: "fit-content",
            maxWidth: "min(360px, calc(100vw - 24px))",
            boxSizing: "border-box",
            overflowX: "auto",
          },
        }}
      >
        <Stack
          direction={"row"}
          gap={1}
          sx={{
            position: "absolute",
            zIndex: 1000,
            p: 1.5,
            flexWrap: "wrap",
            pointerEvents: "none",
            "& > *": { pointerEvents: "auto" },
          }}
        >
          {pin && (
            <Chip
              label={t("page.home.unpin")}
              icon={<PushPin color="error" />}
              onClick={unPin}
              sx={{
                cursor: "pointer",
                fontWeight: 600,
                backgroundColor: "#ffcc80",
                color: "#d84315",
                "&:hover": {
                  backgroundColor: "#ffa726",
                },
              }}
            />
          )}
          {invalidGpsSeri && (
            <Chip
              icon={<LocationOffRounded sx={{ fontSize: 16 }} />}
              label={`Thiết bị ${invalidGpsSeri} chưa có tọa độ GPS hợp lệ`}
              onDelete={() => setInvalidGpsSeri(null)}
              sx={{
                fontWeight: 600,
                backgroundColor: "#fef3c7",
                color: "#92400e",
                border: "1px solid #fcd34d",
                "& .MuiChip-icon": { color: "#d97706" },
              }}
            />
          )}
        </Stack>

        <Map
          ref={mapRef}
          initialViewState={{
            longitude: DEFAULT_CENTER.lng,
            latitude: DEFAULT_CENTER.lat,
            zoom: 5,
          }}
          style={{ width: "100%", height: "100%" }}
          mapStyle="mapbox://styles/mapbox/streets-v11"
          mapboxAccessToken={MAP_BOX_ACCESS_TOKEN}
        >
          {series.map((seri) => {
            const latestData = seriIdToData[seri._id];
            if (!hasValidCoords(latestData)) return null;
            const { longitude, latitude } = latestData;

            return (
              <Fragment key={seri._id}>
                <Marker
                  longitude={longitude!}
                  latitude={latitude!}
                  anchor="bottom"
                  onClick={() => {
                    setInvalidGpsSeri(null);
                    setMarkerOpen(seri._id);
                    setPin(true);
                    flyToData(latestData);
                    onSelectSeri?.(seri._id);
                  }}
                />
                {markerOpen === seri._id && (
                  <Popup
                    longitude={longitude!}
                    latitude={latitude!}
                    onClose={() => setMarkerOpen(null)}
                    closeOnClick={false}
                    anchor="bottom"
                    focusAfterOpen={false}
                    maxWidth="none"
                    offset={[0, -50]}
                  >
                    <SeriDataInfo
                      seri={seri}
                      data={latestData}
                      showNavigate={true}
                    />
                  </Popup>
                )}
              </Fragment>
            );
          })}
        </Map>
      </Box>
    );
  }
);

export default SeriMapBoxMap;
