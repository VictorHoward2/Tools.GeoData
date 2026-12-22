import React, {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { io, Socket } from "socket.io-client";
import { SOCKET_PORT } from "../env";
import { ESocketEventClient, ESocketEventServer } from "../data";
import { useAuthContext } from "./useAuthContext";
import { authContext } from "../api/axios";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";

interface ISocketContextProviderProps {
  children?: React.ReactNode;
}

interface ISocketContext {
  joinChannel(channel: string): void;
  leaveChannel(channel: string, times?: number): void;
  socket: Socket | null;
  connected: boolean;
}

// eslint-disable-next-line react-refresh/only-export-components
export const SocketContext = createContext<ISocketContext>({
  joinChannel: () => {},
  leaveChannel: () => {},
  socket: null,
  connected: false,
});

const CONNECT_STATUS_TOAST_ID_CONNECTED = "CONNECT_STATUS_TOAST_ID_CONNECTED";
const CONNECT_STATUS_TOAST_ID_DISCONNECTED =
  "CONNECT_STATUS_TOAST_ID_DISCONNECTED";

export default function SocketContextProvider({
  children,
}: ISocketContextProviderProps) {
  const channelToCountRef = useRef<Record<string, number>>({});
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState<boolean>(false);
  const { isLogin, logout } = useAuthContext();
  const { t } = useTranslation();

  // Show connect status message
  const connectStatusRef = useRef<boolean | null>(null);
  useEffect(() => {
    const current = connectStatusRef.current;
    if (current == null) {
      connectStatusRef.current = connected;
      return;
    }

    let timeout: NodeJS.Timeout | null = null;

    if (connected) {
      if (toast.isActive(CONNECT_STATUS_TOAST_ID_DISCONNECTED)) {
        toast.dismiss(CONNECT_STATUS_TOAST_ID_DISCONNECTED);
      }
      if (!toast.isActive(CONNECT_STATUS_TOAST_ID_CONNECTED)) {
        // toast(t("common.message.app.socket-connected"), {
        //   toastId: CONNECT_STATUS_TOAST_ID_CONNECTED,
        //   type: "info",
        //   autoClose: 5000,
        //   position: "bottom-left",
        //   hideProgressBar: true,
        // });
      }
    } else {
      if (toast.isActive(CONNECT_STATUS_TOAST_ID_CONNECTED)) {
        toast.dismiss(CONNECT_STATUS_TOAST_ID_CONNECTED);
      }
      if (!toast.isActive(CONNECT_STATUS_TOAST_ID_DISCONNECTED)) {
        timeout = setTimeout(() => {
          toast(t("common.message.app.socket-disconnected"), {
            toastId: CONNECT_STATUS_TOAST_ID_DISCONNECTED,
            type: "error",
            autoClose: false,
            position: "bottom-left",
            hideProgressBar: true,
          });
        }, 5000);
      }
    }
    return () => {
      if (timeout != null) {
        clearTimeout(timeout);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected]);

  // Display error message when socket can not connect when login
  useEffect(() => {
    if (!isLogin || connected) return;
    const timeout = setTimeout(() => {
      if (!toast.isActive(CONNECT_STATUS_TOAST_ID_DISCONNECTED)) {
        toast(t("common.message.app.socket-disconnected"), {
          toastId: CONNECT_STATUS_TOAST_ID_DISCONNECTED,
          type: "error",
          autoClose: false,
          position: "bottom-left",
          hideProgressBar: true,
        });
      }
    }, 1000);
    return () => {
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected, isLogin]);

  // When logout
  useEffect(() => {
    if (!isLogin) {
      connectStatusRef.current = null;

      if (toast.isActive(CONNECT_STATUS_TOAST_ID_CONNECTED)) {
        toast.dismiss(CONNECT_STATUS_TOAST_ID_CONNECTED);
      }
      if (toast.isActive(CONNECT_STATUS_TOAST_ID_DISCONNECTED)) {
        toast.dismiss(CONNECT_STATUS_TOAST_ID_DISCONNECTED);
      }
    }
  }, [isLogin]);

  useEffect(() => {
    if (!isLogin) return;

    let _socket: Socket | null = socket;
    if (_socket == null) {
      const currentUrl = window.location.origin;
      const socketUrl = `${currentUrl.replace(/:\d+$/, "")}:${SOCKET_PORT}`;

      _socket = io(socketUrl, {
        auth: (cb) => {
          const token = authContext.accessToken;
          cb({ accessToken: "Bearer " + token });
        },
        transports: ["websocket"],
        withCredentials: true,
      });
      setSocket(_socket);

      _socket.on("connect", () => {
        console.log("Socket connected");
        setConnected(true);
      });

      _socket.on("disconnect", () => {
        console.log("Socket disconnected");
        setConnected(false);
      });
    }

    let interval: NodeJS.Timeout | null = null;
    if (authContext.accessToken == null) {
      interval = setInterval(() => {
        if (authContext.accessToken != null) {
          if (interval != null) {
            clearInterval(interval);
          }
          _socket.connect();
        }
      }, 100);
    } else {
      _socket.connect();
    }

    return () => {
      _socket.disconnect();
      if (interval != null) {
        clearInterval(interval);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLogin]);

  // Logout this user when server force logout
  useEffect(() => {
    if (socket == null) return;
    const forceLogoutEvent = () => {
      logout();
    };
    socket.on(ESocketEventServer.FORCE_LOGOUT, forceLogoutEvent);
    return () => {
      socket.off(ESocketEventServer.FORCE_LOGOUT, forceLogoutEvent);
    };
  }, [logout, socket]);

  const joinChannel = useCallback(
    (channel: string) => {
      if (socket == null) return;

      const channelToCount = channelToCountRef.current;
      channelToCount[channel] ??= 0;
      channelToCount[channel]++;

      if (channelToCount[channel] === 1) {
        socket.emit(ESocketEventClient.JOIN_CHANNEL, channel);
      }
    },
    [socket]
  );
  const leaveChannel = useCallback(
    (channel: string, times: number = 1) => {
      if (socket == null) return;

      const channelToCount = channelToCountRef.current;
      if (channelToCount[channel]) {
        channelToCount[channel] -= times;
        if (channelToCount[channel] <= 0) {
          channelToCount[channel] = 0;
          socket.emit(ESocketEventClient.LEAVE_CHANNEL, channel);
        }
      }
    },
    [socket]
  );

  return (
    <SocketContext.Provider
      value={{ connected, joinChannel, leaveChannel, socket }}
    >
      {children}
      <div id="app-loading" style={{ display: "none" }}></div>
    </SocketContext.Provider>
  );
}
