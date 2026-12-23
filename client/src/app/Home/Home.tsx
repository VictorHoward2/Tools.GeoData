import { Box, Button, Divider, Stack, useMediaQuery } from "@mui/material";
import Main from "../common/Main";
import { Place } from "@mui/icons-material";
import Timer from "../common/Timer";
import { useEffect, useRef, useState } from "react";
import {
  ISeriDataExposed,
  ISeriExposedSimple,
  IUserExposedSimple,
} from "../../api/data";
import { fetcher } from "../../api";
import { useSocketContext } from "../../contexts/useSocketContext";
import { ESocketEventServer, EUserRole, SOCKET_CHANNEL } from "../../data";
import SeriesList from "./SeriList";
import { useAuthContext } from "../../contexts/useAuthContext";
import { useTranslation } from "react-i18next";
import SeriMapBoxMap from "./SeriMapBoxMap";
import { ISeriMapRef } from "./map-config";

export default function Home() {
  const { t } = useTranslation();

  const [series, setSeries] = useState<ISeriExposedSimple[]>([]);
  const [seriIdToData, setSeriIdToData] = useState<
    Record<string, ISeriDataExposed>
  >({});
  const [latestId, setLatestId] = useState<string | null>(null);
  const [selectedSeriId, setSelectedSeriId] = useState<string | null>(null);
  const { user } = useAuthContext();
  const { socket, connected, joinChannel, leaveChannel } = useSocketContext();
  const isDesktop = useMediaQuery("(min-width:900px)");

  const mapRef = useRef<ISeriMapRef | null>(null);
  const mapWrapperRef = useRef<HTMLDivElement | null>(null);

  // Get all series
  useEffect(() => {
    if (user == null) return;
    if (user.role === EUserRole.ADMIN || user.allowAllSeries) {
      fetcher.searchSeri().then((data) => {
        setSeries(data);
      });
    } else {
      fetcher.getUserSeries(user!._id).then((data) => {
        setSeries(data);
      });
    }

    fetcher.getLatestSeriDataList().then((data) => {
      const dict: Record<string, ISeriDataExposed> = {};
      data.forEach((d) => (dict[d.seri] = d));
      setSeriIdToData(dict);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (socket == null || !connected) return;

    joinChannel(SOCKET_CHANNEL.SERI_DATA_ALL);

    const newSeriDataEvent = (data: ISeriDataExposed) => {
      setSeriIdToData((map) => ({
        ...map,
        [data.seri]: data,
      }));
      setLatestId(data.seri);
    };

    const accountUpdateEvent = (user: IUserExposedSimple) => {
      if (user.role === EUserRole.ADMIN || user.allowAllSeries) {
        fetcher.searchSeri().then((data) => {
          setSeries(data);
        });
      } else {
        fetcher.getUserSeries(user!._id).then((data) => {
          setSeries(data);
        });
      }
    };

    socket.on(ESocketEventServer.NEW_SERI_DATA, newSeriDataEvent);
    socket.on(ESocketEventServer.SELF_USER_CHANGED, accountUpdateEvent);

    return () => {
      leaveChannel(SOCKET_CHANNEL.SERI_DATA_ALL);
      socket.off(ESocketEventServer.NEW_SERI_DATA, newSeriDataEvent);
      socket.off(ESocketEventServer.SELF_USER_CHANGED, accountUpdateEvent);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, connected, joinChannel, leaveChannel]);

  const onSeriClick = (seri: ISeriExposedSimple) => {
    setSelectedSeriId(seri._id);
    const map = mapRef.current;
    if (map == null) return;
    const data = seriIdToData[seri._id];
    if (data != null) {
      map.setCenterData(data, true);
      if (!isDesktop) {
        mapWrapperRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    }
  };

  return (
    <Main
      sx={{
        display: "flex",
        flexDirection: ["column", "column", "row"],
      }}
    >
      <Stack
        direction="column"
        gap={[0, 0, 1]}
        className="left-wrapper"
        sx={{
          width: ["100%", "100%", "300px"],
          height: ["auto", "auto", "100%"],
          boxSizing: "border-box",
          flexShrink: 0,
        }}
      >
        <SeriesList
          series={series}
          seriIdToData={seriIdToData}
          selectedSeriId={selectedSeriId}
          onSeriClick={onSeriClick}
        />
        <Divider />
        <Stack
          direction={["row", "row", "column"]}
          sx={{
            width: "100%",
            alignItems: ["center", "center", "stretch"],
            justifyContent: ["space-between", "space-between", "flex-start"],
            flexWrap: ["wrap", "nowrap", "nowrap"],
          }}
        >
          <Box className="description-wrapper" sx={{ p: [0.5, 1] }}>
            <Box
              component={"h2"}
              sx={{
                marginTop: 0,
                marginBottom: [0.5, 0.5, 1],
                fontSize: ["0.95rem", "1rem", "1.25rem"],
                display: ["none", "none", "block"],
              }}
            >
              {t("page.home.description")}
            </Box>
            <Stack direction="row" gap={[0.25, 1]}>
              <Button
                variant="text"
                color="error"
                size="small"
                startIcon={<Place />}
                sx={{
                  textTransform: "none",
                  whiteSpace: "nowrap",
                  px: [0.5, 1],
                  fontSize: ["0.75rem", "0.85rem", "0.875rem"],
                }}
              >
                {t("page.home.connecting")}
              </Button>
              <Button
                variant="text"
                color="info"
                size="small"
                startIcon={<Place />}
                sx={{
                  textTransform: "none",
                  whiteSpace: "nowrap",
                  px: [0.5, 1],
                  fontSize: ["0.75rem", "0.85rem", "0.875rem"],
                }}
              >
                {t("page.home.disconnected")}
              </Button>
            </Stack>
          </Box>
          <Divider sx={{ display: ["none", "none", "block"] }} />
          <Box className="time-wrapper" sx={{ p: [0.5, 1], flexShrink: 0 }}>
            <Timer />
          </Box>
        </Stack>
      </Stack>
      <Box
        ref={mapWrapperRef}
        className="right-wrapper"
        sx={{
          flex: 1,
          height: ["unset", "unset", "100%"],
          minHeight: ["60dvh", "60dvh", "unset"],
          boxSizing: "border-box",
          textAlign: "center",
        }}
      >
        <SeriMapBoxMap
          ref={mapRef}
          latestId={latestId}
          seriIdToData={seriIdToData}
          series={series}
          onSelectSeri={setSelectedSeriId}
        />
      </Box>
    </Main>
  );
}
