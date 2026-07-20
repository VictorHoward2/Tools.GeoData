import { useEffect, useMemo, useState } from "react";
import { IAccountRequestExposedSimple } from "../../../api/data";
import { useSocketContext } from "../../../contexts/useSocketContext";
import { ESocketEventServer, SOCKET_CHANNEL } from "../../../data";

export default function useSocketAccChange(
  requests: IAccountRequestExposedSimple[]
) {
  const { socket, connected, joinChannel, leaveChannel } = useSocketContext();

  const [socketAddeds, setSocketAddeds] = useState<
    IAccountRequestExposedSimple[]
  >([]);
  const [socketRemoveds, setSocketRemoveds] = useState<
    IAccountRequestExposedSimple[]
  >([]);
  const [socketApproveds, setSocketApproveds] = useState<
    IAccountRequestExposedSimple[]
  >([]);

  useEffect(() => {
    let addEvent: any = null;
    let removeEvent: any = null;
    let updateEvent: any = null;
    if (socket != null && connected) {
      joinChannel(SOCKET_CHANNEL.MANAGE_ACCOUNT_REQUEST_ALL);

      addEvent = (data: IAccountRequestExposedSimple) => {
        setSocketAddeds((list) => {
          const result = list.filter((l) => l._id !== data._id);
          result.push(data);
          return result;
        });
      };
      removeEvent = (data: IAccountRequestExposedSimple) => {
        setSocketRemoveds((list) => {
          const result = list.filter((l) => l._id !== data._id);
          result.push(data);
          return result;
        });
      };
      updateEvent = (data: IAccountRequestExposedSimple) => {
        setSocketApproveds((list) => {
          const result = list.filter((l) => l._id !== data._id);
          result.push(data);
          return result;
        });
      };
      socket.on(ESocketEventServer.AN_ACCOUNT_REQUEST_CREATED, addEvent);
      socket.on(ESocketEventServer.AN_ACCOUNT_REQUEST_REMOVED, removeEvent);
      socket.on(ESocketEventServer.AN_ACCOUNT_REQUEST_APPROVED, updateEvent);
    }
    return () => {
      if (socket != null) {
        leaveChannel(SOCKET_CHANNEL.MANAGE_ACCOUNT_REQUEST_ALL);
        if (addEvent != null) {
          socket.off(ESocketEventServer.AN_ACCOUNT_REQUEST_CREATED, addEvent);
        }
        if (removeEvent != null) {
          socket.off(
            ESocketEventServer.AN_ACCOUNT_REQUEST_REMOVED,
            removeEvent
          );
        }
        if (updateEvent != null) {
          socket.off(
            ESocketEventServer.AN_ACCOUNT_REQUEST_APPROVED,
            updateEvent
          );
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joinChannel, leaveChannel, socket, connected]);

  const addeds = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    requests.forEach((user) => {
      idToUpdatedTime[user._id] = user.updatedAt;
    });
    // if current list is not contain this removed user => return
    return socketAddeds.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime == null) return true;
      return false;
    });
  }, [socketAddeds, requests]);

  const removeds = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    requests.forEach((user) => {
      idToUpdatedTime[user._id] = user.updatedAt;
    });
    // if current list is contain this removed user => return
    return socketRemoveds.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null) return true;
      return false;
    });
  }, [socketRemoveds, requests]);

  const approveds = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    requests.forEach((user) => {
      idToUpdatedTime[user._id] = user.updatedAt;
    });
    // if current list is contain this and updated => return
    return socketApproveds.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null && updatedTime < s.updatedAt) return true;
      return false;
    });
  }, [socketApproveds, requests]);

  return {
    addeds,
    approveds,
    removeds,
  };
}
