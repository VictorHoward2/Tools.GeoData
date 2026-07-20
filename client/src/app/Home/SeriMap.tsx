import {
  GoogleMap,
  MarkerF,
  InfoWindowF,
  useJsApiLoader,
} from "@react-google-maps/api";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Box, Chip, Skeleton, Stack } from "@mui/material";
import {
  ICoordinates,
  ISeriDataExposed,
  ISeriExposedSimple,
} from "../../api/data";
import { GOOGLE_MAP_API_KEY } from "../../env";
import SeriDataInfo from "../common/SeriDataInfo";
import { PushPin } from "@mui/icons-material";

interface IProps {
  series: ISeriExposedSimple[];
  seriIdToData: Record<string, ISeriDataExposed>;
  latestId: string | null;
}

export interface ISeriMapRef {
  setCenterData(data: ISeriDataExposed, pin?: boolean): void;
  setPin(pin: boolean): void;
}

const SeriMap = forwardRef<ISeriMapRef, IProps>(
  ({ series, seriIdToData, latestId }, ref) => {
    const { isLoaded } = useJsApiLoader({
      id: "google-map-script",
      googleMapsApiKey: GOOGLE_MAP_API_KEY,
    });

    const mapRef = useRef<google.maps.Map>();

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
              label={"Bỏ ghim"}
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
        {isLoaded ? (
          <GoogleMap
            center={center}
            zoom={16}
            mapContainerStyle={{
              width: "100%",
              height: "100%",
              boxSizing: "border-box",
            }}
            onLoad={(map) => {
              mapRef.current = map;
            }}
          >
            {series.map((seri, idx) => {
              const latestData = seriIdToData[seri._id];
              const { longitude, latitude } = latestData ?? {};
              if (latitude != null && longitude != null) {
                return (
                  <MarkerF
                    key={seri._id}
                    position={{
                      lat: latitude,
                      lng: longitude,
                    }}
                    onClick={() => {
                      setMarkerOpen(seri._id);
                      setPin(true);
                    }}
                  >
                    {markerOpen === seri._id && (
                      <InfoWindowF
                        position={{
                          lat: latitude,
                          lng: longitude,
                        }}
                        onCloseClick={() => {
                          setMarkerOpen(null);
                        }}
                      >
                        <SeriDataInfo
                          seri={seri}
                          data={latestData}
                          showNavigate={true}
                        />
                      </InfoWindowF>
                    )}
                  </MarkerF>
                );
              } else {
                return <Box key={idx}></Box>;
              }
            })}
          </GoogleMap>
        ) : (
          <Skeleton
            variant="rectangular"
            sx={{ width: "100%", height: "100%" }}
          />
        )}
      </Box>
    );
  }
);

export default SeriMap;
