import { Box, Button, Divider, Stack } from "@mui/material";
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
  const { user } = useAuthContext();
  const { socket, connected, joinChannel, leaveChannel } = useSocketContext();

  const mapRef = useRef<ISeriMapRef | null>(null);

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
    const map = mapRef.current;
    if (map == null) return;
    const data = seriIdToData[seri._id];
    if (data != null) {
      map.setCenterData(data, true);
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
        direction={["row", "row", "column"]}
        gap={1}
        className="left-wrapper"
        sx={{
          width: ["unset", "unset", "300px"],
          height: ["300px", "300px", "100%"],
          boxSizing: "border-box",
        }}
      >
        <SeriesList
          series={series}
          seriIdToData={seriIdToData}
          onSeriClick={onSeriClick}
        />
        <Divider />
        <Stack
          direction={["column"]}
          sx={{
            width: ["40%", "40%", "unset"],
            maxWidth: ["300px", "300px", "unset"],
          }}
        >
          <Box className="description-wrapper" sx={{ p: 1 }}>
            <Box component={"h2"} sx={{ marginTop: 0 }}>
              {t("page.home.description")}
            </Box>
            <Stack direction={["column", "column", "row"]} gap={1}>
              <Button
                variant="text"
                color="error"
                startIcon={<Place />}
                sx={{ textTransform: "none" }}
              >
                {t("page.home.connecting")}
              </Button>
              <Button
                variant="text"
                color="info"
                startIcon={<Place />}
                sx={{ textTransform: "none" }}
              >
                {t("page.home.disconnected")}
              </Button>
            </Stack>
          </Box>
          <Divider />
          <Box className="time-wrapper" sx={{ p: 1 }}>
            <Timer />
          </Box>
        </Stack>
      </Stack>
      <Box
        className="right-wrapper"
        sx={{
          flex: 1,
          height: ["unset", "unset", "100%"],
          minHeight: ["400px", "400px", "unset"],
          boxSizing: "border-box",
          textAlign: "center",
        }}
      >
        <SeriMapBoxMap
          ref={mapRef}
          latestId={latestId}
          seriIdToData={seriIdToData}
          series={series}
        />
      </Box>
    </Main>
  );
}
