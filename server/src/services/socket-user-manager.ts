import { Server, Socket } from "socket.io";
import { ITokenPayload } from "../data";
import { ENV } from "../config";
import { LoggerService } from "./logger";

export interface ISocketUserData {
  userId: string;
  socketIds: string[];
}

const TRANSFER_DATA_EVENT = "SocketUserManager.data";
export class SocketUserManager {
  private _userIdToSockets: Record<string, Socket[]>;
  private _server: Server;

  get userIdToSockets() {
    return this._userIdToSockets;
  }

  get server() {
    return this._server;
  }

  constructor(server: Server) {
    this._userIdToSockets = {};
    this._server = server;

    // Provide current data
    server.on(TRANSFER_DATA_EVENT, (callback) => {
      callback(this.data);
    });
  }

  onSocketConnect(socket: Socket) {
    const authContext = socket.data?.authContext as ITokenPayload | undefined;
    if (authContext) {
      this.userIdToSockets[authContext._id] ??= [];
      this.userIdToSockets[authContext._id].push(socket);
    }
  }

  onSocketDisconnect(socket: Socket) {
    const authContext = socket.data?.authContext as ITokenPayload | undefined;
    if (authContext) {
      this.userIdToSockets[authContext._id] ??= [];
      this.userIdToSockets[authContext._id] = this.userIdToSockets[
        authContext._id
      ].filter((_socket) => _socket.id !== socket.id);
    }
  }

  get data(): ISocketUserData[] {
    return Object.keys(this.userIdToSockets).map((userId): ISocketUserData => {
      return {
        userId: userId,
        socketIds: this.userIdToSockets[userId].map((socket) => socket.id),
      };
    });
  }

  async getAllData(): Promise<ISocketUserData[]> {
    return new Promise((resolve) => {
      const map: Record<string, string[]> = {};
      let responseCount: number = 0;
      let resolved: boolean = false;
      let timeout: NodeJS.Timeout | null = null;

      const handle = (_: unknown, args: unknown[]) => {
        const socketData: ISocketUserData[] = [];
        try {
          if (Array.isArray(args) && args[0] != null) {
            socketData.push(...(args[0] as ISocketUserData[]));
          }
        } catch (error) {
          LoggerService.instance.error(
            "An error occurred while receive socket data",
            error
          );
        }

        ++responseCount;
        for (const dat of socketData) {
          map[dat.userId] ??= [];
          map[dat.userId].push(...dat.socketIds);
        }

        const resolver = () => {
          resolved = true;
          resolve(
            Object.keys(map).map((userId): ISocketUserData => {
              return {
                userId: userId,
                socketIds: map[userId],
              };
            })
          );
        };

        if (responseCount >= ENV.MAX_INSTANCE) {
          if (timeout != null) {
            clearTimeout(timeout);
          }
          if (!resolved) {
            resolver();
          }
        }
        timeout = setTimeout(() => {
          if (!resolved) {
            resolver();
          }
        }, 5000);
      };

      // Current data
      handle(null, [this.data]);
      // Other workers data
      this.server.serverSideEmit(TRANSFER_DATA_EVENT, handle);
    });
  }
}
