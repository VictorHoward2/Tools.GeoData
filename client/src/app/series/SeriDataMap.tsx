import {
  GoogleMap,
  MarkerF,
  InfoWindowF,
  useJsApiLoader,
} from "@react-google-maps/api";
import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Box, Chip, Skeleton, Stack } from "@mui/material";
import { ICoordinates } from "../../api/data";
import { ISeriDataRow } from "./SeriDataTable";
import { GOOGLE_MAP_API_KEY } from "../../env";
import SeriDataInfo from "../common/SeriDataInfo";
import { PushPin } from "@mui/icons-material";
import {
  ESeriDataMapDisplayTarget,
  ISeriDataMapProps,
  ISeriDataMapRef,
} from "./map-config";
import { useTranslation } from "react-i18next";

const SeriDataMap = forwardRef<ISeriDataMapRef, ISeriDataMapProps>(
  ({ seri, latestData }, ref) => {
    const { t } = useTranslation();

    const { isLoaded } = useJsApiLoader({
      id: "google-map-script",
      googleMapsApiKey: GOOGLE_MAP_API_KEY,
    });

    const mapRef = useRef<google.maps.Map>();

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

    const [markerOpen, setMarkerOpen] = useState<boolean>(true);
    const isValidData =
      seri != null &&
      displayData != null &&
      displayData.latitude != null &&
      displayData.longitude != null;

    const updateViewModeByData = useCallback(
      (displayData: ISeriDataRow | null, zoom?: boolean) => {
        if (
          displayData != null &&
          displayData.latitude != null &&
          displayData.longitude != null
        ) {
          setCenter({
            lat: displayData.latitude!,
            lng: displayData.longitude!,
          });
          setMarkerOpen(true);
          if (mapRef.current && zoom !== false) {
            mapRef.current.setZoom(10);
          }
        }
      },
      []
    );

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
        }}
        ref={ref}
      >
        <Stack
          sx={{ position: "absolute", left: 0, top: 0, p: 1, zIndex: 1 }}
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
            {isValidData && (
              <MarkerF
                position={{
                  lat: displayData.latitude!,
                  lng: displayData.longitude!,
                }}
                onClick={() => setMarkerOpen(!markerOpen)}
              >
                {markerOpen && (
                  <InfoWindowF
                    position={{
                      lat: displayData.latitude!,
                      lng: displayData.longitude!,
                    }}
                    onCloseClick={() => setMarkerOpen(false)}
                  >
                    <SeriDataInfo seri={seri} data={displayData} />
                  </InfoWindowF>
                )}
              </MarkerF>
            )}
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

export default SeriDataMap;
