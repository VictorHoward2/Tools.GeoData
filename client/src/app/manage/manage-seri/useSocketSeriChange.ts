import { useEffect, useMemo, useState } from "react";
import { ISeriExposedSimple } from "../../../api/data";
import { useSocketContext } from "../../../contexts/useSocketContext";
import { ESocketEventServer, SOCKET_CHANNEL } from "../../../data";

export default function useSocketSeriChange(series: ISeriExposedSimple[]) {
  const { socket, connected, joinChannel, leaveChannel } = useSocketContext();

  const [socketAddeds, setSocketAddeds] = useState<ISeriExposedSimple[]>([]);
  const [socketRemoveds, setSocketRemoveds] = useState<ISeriExposedSimple[]>(
    []
  );
  const [socketUpdateds, setSocketUpdateds] = useState<ISeriExposedSimple[]>(
    []
  );

  useEffect(() => {
    let addEvent: any = null;
    let removeEvent: any = null;
    let updateEvent: any = null;
    if (socket != null && connected) {
      joinChannel(SOCKET_CHANNEL.MANAGE_SERI_ALL);

      addEvent = (data: ISeriExposedSimple) => {
        setSocketAddeds((list) => {
          const result = list.filter((l) => l._id !== data._id);
          result.push(data);
          return result;
        });
      };
      removeEvent = (data: ISeriExposedSimple) => {
        setSocketRemoveds((list) => {
          const result = list.filter((l) => l._id !== data._id);
          result.push(data);
          return result;
        });
      };
      updateEvent = (data: ISeriExposedSimple) => {
        setSocketUpdateds((list) => {
          const result = list.filter((l) => l._id !== data._id);
          result.push(data);
          return result;
        });
      };
      socket.on(ESocketEventServer.A_SERI_CREATED, addEvent);
      socket.on(ESocketEventServer.A_SERI_REMOVED, removeEvent);
      socket.on(ESocketEventServer.A_SERI_UPDATED, updateEvent);
    }
    return () => {
      if (socket != null) {
        leaveChannel(SOCKET_CHANNEL.MANAGE_SERI_ALL);
        if (addEvent != null) {
          socket.off(ESocketEventServer.A_SERI_CREATED, addEvent);
        }
        if (removeEvent != null) {
          socket.off(ESocketEventServer.A_SERI_REMOVED, removeEvent);
        }
        if (updateEvent != null) {
          socket.off(ESocketEventServer.A_SERI_UPDATED, updateEvent);
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joinChannel, leaveChannel, socket, connected]);

  const addeds = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    series.forEach((seri) => {
      idToUpdatedTime[seri._id] = seri.updatedAt;
    });
    // if current list is not contain this removed user => return
    return socketAddeds.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime == null) return true;
      return false;
    });
  }, [socketAddeds, series]);

  const removeds = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    series.forEach((seri) => {
      idToUpdatedTime[seri._id] = seri.updatedAt;
    });
    // if current list is contain this removed user => return
    return socketRemoveds.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null) return true;
      return false;
    });
  }, [socketRemoveds, series]);

  const updateds = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    series.forEach((seri) => {
      idToUpdatedTime[seri._id] = seri.updatedAt;
    });
    // if current list is contain this and updated => return
    return socketUpdateds.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null && updatedTime < s.updatedAt) return true;
      return false;
    });
  }, [socketUpdateds, series]);

  return {
    addeds,
    updateds,
    removeds,
  };
}
