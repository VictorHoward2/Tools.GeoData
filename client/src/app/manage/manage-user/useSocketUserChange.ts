import { useEffect, useMemo, useState } from "react";
import { IUserExposedSimple } from "../../../api/data";
import { useSocketContext } from "../../../contexts/useSocketContext";
import { ESocketEventServer, SOCKET_CHANNEL } from "../../../data";

export default function useSocketUserChange(users: IUserExposedSimple[]) {
  const { socket, connected, joinChannel, leaveChannel } = useSocketContext();

  const [socketAddeds, setSocketAddeds] = useState<IUserExposedSimple[]>([]);
  const [socketRemoveds, setSocketRemoveds] = useState<IUserExposedSimple[]>(
    []
  );
  const [socketUpdateds, setSocketUpdateds] = useState<IUserExposedSimple[]>(
    []
  );

  useEffect(() => {
    let addEvent: any = null;
    let removeEvent: any = null;
    let updateEvent: any = null;
    if (socket != null && connected) {
      joinChannel(SOCKET_CHANNEL.MANAGE_USER_ALL);

      addEvent = (data: IUserExposedSimple) => {
        setSocketAddeds((list) => {
          const result = list.filter((l) => l._id !== data._id);
          result.push(data);
          return result;
        });
      };
      removeEvent = (data: IUserExposedSimple) => {
        setSocketRemoveds((list) => {
          const result = list.filter((l) => l._id !== data._id);
          result.push(data);
          return result;
        });
      };
      updateEvent = (data: IUserExposedSimple) => {
        setSocketUpdateds((list) => {
          const result = list.filter((l) => l._id !== data._id);
          result.push(data);
          return result;
        });
      };
      socket.on(ESocketEventServer.AN_USER_CREATED, addEvent);
      socket.on(ESocketEventServer.AN_USER_REMOVED, removeEvent);
      socket.on(ESocketEventServer.AN_USER_CHANGED, updateEvent);
    }
    return () => {
      if (socket != null) {
        leaveChannel(SOCKET_CHANNEL.MANAGE_USER_ALL);
        if (addEvent != null) {
          socket.off(ESocketEventServer.AN_USER_CREATED, addEvent);
        }
        if (removeEvent != null) {
          socket.off(ESocketEventServer.AN_USER_REMOVED, removeEvent);
        }
        if (updateEvent != null) {
          socket.off(ESocketEventServer.AN_USER_CHANGED, updateEvent);
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joinChannel, leaveChannel, socket, connected]);

  const addeds = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    users.forEach((user) => {
      idToUpdatedTime[user._id] = user.updatedAt;
    });
    // if current list is not contain this removed user => return
    return socketAddeds.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime == null) return true;
      return false;
    });
  }, [socketAddeds, users]);

  const removeds = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    users.forEach((user) => {
      idToUpdatedTime[user._id] = user.updatedAt;
    });
    // if current list is contain this removed user => return
    return socketRemoveds.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null) return true;
      return false;
    });
  }, [socketRemoveds, users]);

  const updateds = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    users.forEach((user) => {
      idToUpdatedTime[user._id] = user.updatedAt;
    });
    // if current list is contain this and updated => return
    return socketUpdateds.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null && updatedTime < s.updatedAt) return true;
      return false;
    });
  }, [socketUpdateds, users]);

  return {
    addeds,
    updateds,
    removeds,
  };
}
