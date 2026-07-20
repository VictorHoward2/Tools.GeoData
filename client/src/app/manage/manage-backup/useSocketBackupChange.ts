import { useEffect, useMemo, useState } from "react";
import { IBackupExposedSimple } from "../../../api/data";
import { useSocketContext } from "../../../contexts/useSocketContext";
import { ESocketEventServer, SOCKET_CHANNEL } from "../../../data";

export default function useSocketBackupChange(backups: IBackupExposedSimple[]) {
  const { socket, connected, joinChannel, leaveChannel } = useSocketContext();

  const [socketAddeds, setSocketAddeds] = useState<IBackupExposedSimple[]>([]);
  const [socketRunnings, setSocketRunnings] = useState<IBackupExposedSimple[]>(
    []
  );
  const [socketCancels, setSocketCancels] = useState<IBackupExposedSimple[]>(
    []
  );
  const [socketErrors, setSocketErrors] = useState<IBackupExposedSimple[]>([]);
  const [socketSuccesses, setSocketSuccesses] = useState<
    IBackupExposedSimple[]
  >([]);
  const [socketPendings, setSocketPendings] = useState<IBackupExposedSimple[]>(
    []
  );
  const [socketRemoveds, setSocketRemoveds] = useState<IBackupExposedSimple[]>(
    []
  );

  useEffect(() => {
    if (socket == null || !connected) return;

    const addEvent = (data: IBackupExposedSimple) => {
      setSocketAddeds((list) => {
        const result = list.filter((l) => l._id !== data._id);
        result.push(data);
        return result;
      });
    };
    const runEvent = (data: IBackupExposedSimple) => {
      setSocketRunnings((list) => {
        const result = list.filter((l) => l._id !== data._id);
        result.push(data);
        return result;
      });
    };
    const cancelEvent = (data: IBackupExposedSimple) => {
      setSocketCancels((list) => {
        const result = list.filter((l) => l._id !== data._id);
        result.push(data);
        return result;
      });
    };
    const successEvent = (data: IBackupExposedSimple) => {
      setSocketSuccesses((list) => {
        const result = list.filter((l) => l._id !== data._id);
        result.push(data);
        return result;
      });
    };
    const errorEvent = (data: IBackupExposedSimple) => {
      setSocketErrors((list) => {
        const result = list.filter((l) => l._id !== data._id);
        result.push(data);
        return result;
      });
    };
    const pendingEvent = (data: IBackupExposedSimple) => {
      setSocketPendings((list) => {
        const result = list.filter((l) => l._id !== data._id);
        result.push(data);
        return result;
      });
    };
    const removeEvent = (data: IBackupExposedSimple) => {
      setSocketRemoveds((list) => {
        const result = list.filter((l) => l._id !== data._id);
        result.push(data);
        return result;
      });
    };

    joinChannel(SOCKET_CHANNEL.MANAGE_BACKUP_ALL);
    socket.on(ESocketEventServer.A_BACKUP_CREATED, addEvent);
    socket.on(ESocketEventServer.A_BACKUP_RUNNING, runEvent);
    socket.on(ESocketEventServer.A_BACKUP_CANCELED, cancelEvent);
    socket.on(ESocketEventServer.A_BACKUP_SUCCESS, successEvent);
    socket.on(ESocketEventServer.A_BACKUP_ERROR, errorEvent);
    socket.on(ESocketEventServer.A_BACKUP_PENDING, pendingEvent);
    socket.on(ESocketEventServer.A_BACKUP_REMOVED, removeEvent);

    return () => {
      leaveChannel(SOCKET_CHANNEL.MANAGE_BACKUP_ALL);
      socket.off(ESocketEventServer.A_BACKUP_CREATED, addEvent);
      socket.off(ESocketEventServer.A_BACKUP_RUNNING, runEvent);
      socket.off(ESocketEventServer.A_BACKUP_CANCELED, cancelEvent);
      socket.off(ESocketEventServer.A_BACKUP_SUCCESS, successEvent);
      socket.off(ESocketEventServer.A_BACKUP_ERROR, errorEvent);
      socket.off(ESocketEventServer.A_BACKUP_PENDING, pendingEvent);
      socket.off(ESocketEventServer.A_BACKUP_REMOVED, removeEvent);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joinChannel, leaveChannel, socket, connected]);

  const addeds = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    backups.forEach((seri) => {
      idToUpdatedTime[seri._id] = seri.updatedAt;
    });
    // if current list is not contain this removed user => return
    return socketAddeds.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime == null) return true;
      return false;
    });
  }, [socketAddeds, backups]);

  const runnings = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    backups.forEach((seri) => {
      idToUpdatedTime[seri._id] = seri.updatedAt;
    });
    // if current list is contain this and updated => return
    return socketRunnings.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null && updatedTime < s.updatedAt) return true;
      return false;
    });
  }, [socketRunnings, backups]);

  const cancels = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    backups.forEach((seri) => {
      idToUpdatedTime[seri._id] = seri.updatedAt;
    });
    // if current list is contain this and updated => return
    return socketCancels.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null && updatedTime < s.updatedAt) return true;
      return false;
    });
  }, [socketCancels, backups]);

  const errors = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    backups.forEach((seri) => {
      idToUpdatedTime[seri._id] = seri.updatedAt;
    });
    // if current list is contain this and updated => return
    return socketErrors.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null && updatedTime < s.updatedAt) return true;
      return false;
    });
  }, [socketErrors, backups]);

  const successes = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    backups.forEach((seri) => {
      idToUpdatedTime[seri._id] = seri.updatedAt;
    });
    // if current list is contain this and updated => return
    return socketSuccesses.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null && updatedTime < s.updatedAt) return true;
      return false;
    });
  }, [socketSuccesses, backups]);

  const pendings = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    backups.forEach((seri) => {
      idToUpdatedTime[seri._id] = seri.updatedAt;
    });
    // if current list is contain this and updated => return
    return socketPendings.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null && updatedTime < s.updatedAt) return true;
      return false;
    });
  }, [socketPendings, backups]);

  const removeds = useMemo(() => {
    const idToUpdatedTime: Record<string, number> = {};
    backups.forEach((backup) => {
      idToUpdatedTime[backup._id] = backup.updatedAt;
    });
    // if current list is contain this removed backup => return
    return socketRemoveds.filter((s) => {
      const updatedTime = idToUpdatedTime[s._id];
      if (updatedTime != null) return true;
      return false;
    });
  }, [socketRemoveds, backups]);

  return {
    addeds,
    runnings,
    cancels,
    errors,
    successes,
    pendings,
    removeds,
  };
}
