import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Box, Chip, Stack } from "@mui/material";
import { ICoordinates, ISeriDataExposed } from "../../api/data";
import SeriDataInfo from "../common/SeriDataInfo";
import { PushPin } from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import { ISeriMapProps, ISeriMapRef } from "./map-config";
import "mapbox-gl/dist/mapbox-gl.css";
import Map, { MapRef, Marker, Popup } from "react-map-gl/mapbox";
import { MAP_BOX_ACCESS_TOKEN } from "../../env";

const SeriMapBoxMap = forwardRef<ISeriMapRef, ISeriMapProps>(
  ({ series, seriIdToData, latestId }, ref) => {
    const { t } = useTranslation();

    const mapRef = useRef<MapRef | null>(null);

    const [center, setCenter] = useState<ICoordinates>({
      lat: 21.0285,
      lng: 105.8542,
    });

    const [markerOpen, setMarkerOpen] = useState<string | null>(null);
    const [pin, setPin] = useState<boolean>(false);

    const showMarker = useCallback(
      (data: ISeriDataExposed, force?: boolean) => {
        if (force || markerOpen == null) {
          setMarkerOpen(data.seri);
          return;
        }

        // Do nothing if marker already shown or a seri is pining
        if (data.seri === markerOpen || pin) return;

        const currentData = seriIdToData[markerOpen];
        if (
          currentData == null ||
          Date.now() - new Date(currentData.time).getTime() > 10000
        ) {
          setMarkerOpen(data.seri);
          setCenter({
            lat: data.latitude ?? 0,
            lng: data.longitude ?? 0,
          });
          const map = mapRef.current;
          console.log("Set center");
          if (map && data.longitude != null && data.latitude != null) {
            map.setCenter({
              lat: data.latitude,
              lng: data.longitude,
            });
          }
        }
      },
      [markerOpen, pin, seriIdToData]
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
        setCenterData: (data, pin) => {
          showMarker(data, true);
          if (pin) {
            setPin(pin);
          }
        },
        setPin: (pin: boolean) => {
          if (pin) {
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
          ".mapboxgl-popup-content": {
            width: "fit-content",
          },
        }}
        ref={ref}
      >
        <Stack
          direction={"row"}
          gap={1}
          sx={{ position: "absolute", zIndex: "1000", p: 2 }}
        >
          {pin && (
            <Chip
              label={t("page.home.unpin")}
              icon={<PushPin color="error" />}
              onClick={unPin}
              disabled={!pin}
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
          {series.map((seri, idx) => {
            const latestData = seriIdToData[seri._id];
            const { longitude, latitude } = latestData ?? {};
            if (latitude != null && longitude != null) {
              return (
                <>
                  <Marker
                    key={seri._id}
                    longitude={longitude}
                    latitude={latitude}
                    anchor="bottom"
                    onClick={() => {
                      setMarkerOpen(seri._id);
                      setPin(true);
                    }}
                  ></Marker>
                  {markerOpen === seri._id && (
                    <Popup
                      key={seri._id}
                      longitude={longitude}
                      latitude={latitude}
                      onClose={() => setMarkerOpen(null)}
                      closeOnClick={false}
                      anchor="bottom"
                      focusAfterOpen={false}
                      offset={[0, -60]}
                    >
                      <SeriDataInfo
                        seri={seri}
                        data={latestData}
                        showNavigate={true}
                      />
                    </Popup>
                  )}
                </>
              );
            } else {
              return <Box key={idx}></Box>;
            }
          })}
        </Map>
      </Box>
    );
  }
);

export default SeriMapBoxMap;
