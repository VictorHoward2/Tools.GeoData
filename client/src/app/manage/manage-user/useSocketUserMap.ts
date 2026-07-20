import { useEffect, useRef, useState } from "react";
import { ISocketUserData } from "../../../api/data";
import { useSocketContext } from "../../../contexts/useSocketContext";
import { ESocketEventClient, ESocketEventServer } from "../../../data";

interface ISocketOnlineOfflineData {
  userId: string;
  socketId: string;
}

export default function useSocketUserMap() {
  const { socket, connected } = useSocketContext();
  const [socketUserMap, setSocketUserMap] = useState<
    Record<string, ISocketUserData>
  >({});
  const lastTimeFetch = useRef<number | null>(null);

  useEffect(() => {
    if (!connected || socket == null) return;
    if (lastTimeFetch.current == null) {
      lastTimeFetch.current = Date.now();
      socket.emit(
        ESocketEventClient.GET_USERS_CONNECTED_STATUS,
        (data: ISocketUserData[]) => {
          if (data) {
            const map: Record<string, ISocketUserData> = {};
            data.forEach((d) => {
              map[d.userId] = d;
            });
            setSocketUserMap(map);
          }
        }
      );
    }

    const onlineEvent = (data: ISocketOnlineOfflineData) => {
      setSocketUserMap((map) => {
        const socketIds = map[data.userId]?.socketIds;
        if (socketIds != null && !socketIds.includes(data.socketId)) {
          map[data.userId].socketIds.push(data.socketId);
        }

        return {
          ...map,
        };
      });
    };

    const offlineEvent = (data: ISocketOnlineOfflineData) => {
      setSocketUserMap((map) => {
        const socketIds = map[data.userId]?.socketIds;
        if (socketIds != null) {
          map[data.userId].socketIds = socketIds.filter(
            (s) => s !== data.socketId
          );
        }

        return {
          ...map,
        };
      });
    };

    socket.on(ESocketEventServer.AN_USER_ONLINE, onlineEvent);
    socket.on(ESocketEventServer.AN_USER_OFFLINE, offlineEvent);

    return () => {
      socket.off(ESocketEventServer.AN_USER_ONLINE, onlineEvent);
      socket.off(ESocketEventServer.AN_USER_OFFLINE, offlineEvent);
    };
  }, [socket, connected]);

  return {
    socketUserMap,
  };
}
