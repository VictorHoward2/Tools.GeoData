import { Box, Button, Stack } from "@mui/material";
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
import SeriMap, { ISeriMapRef } from "./SeriMap";
import SeriesList from "./SeriList";
import { useAuthContext } from "../../contexts/useAuthContext";

export default function Home() {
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
        flexDirection: "row",
      }}
    >
      <Stack
        direction={"column"}
        gap={1}
        className="left-wrapper"
        sx={{
          width: "300px",
          height: "100%",
          boxSizing: "border-box",
        }}
      >
        <SeriesList
          series={series}
          seriIdToData={seriIdToData}
          onSeriClick={onSeriClick}
        />
        <Box className="description-wrapper" sx={{ p: 1 }}>
          <Box component={"h2"} sx={{}}>
            Mô tả
          </Box>
          <Stack direction={"row"} gap={1}>
            <Button
              variant="text"
              color="error"
              startIcon={<Place />}
              sx={{ textTransform: "none" }}
            >
              Đang kết nối
            </Button>
            <Button
              variant="text"
              color="info"
              startIcon={<Place />}
              sx={{ textTransform: "none" }}
            >
              Ngắt kết nối
            </Button>
          </Stack>
        </Box>
        <Box className="time-wrapper" sx={{ p: 4 }}>
          <Timer />
        </Box>
      </Stack>
      <Box
        className="right-wrapper"
        sx={{
          flex: 1,
          height: "100%",
          boxSizing: "border-box",
          textAlign: "center",
        }}
      >
        <SeriMap
          ref={mapRef}
          latestId={latestId}
          seriIdToData={seriIdToData}
          series={series}
        />
      </Box>
    </Main>
  );
}
