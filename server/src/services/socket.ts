import { Server, Socket } from "socket.io";
import {
  ESocketEventClient,
  ESocketEventServer,
  EUserRole,
  ITokenPayload,
  IWorkerEvent,
  SOCKET_CHANNEL,
} from "../data";
import {
  SocketBackupHandlerService,
  SocketSeriHandlerService,
  SocketUserHandlerService,
} from "./socket-handler";
import { ISocketData } from "./socket-worker";
import { LoggerService } from "./logger";
import { SocketUserManager } from "./socket-user-manager";

export enum EServerSideEvent {
  LOGOUT_USER = "LOGOUT_USER",
}
export interface IUserConnectedStatus {
  _id: string;
  numberOfSockets: number;
}

export class SocketService {
  private _server: Server;
  private get server() {
    return this._server;
  }

  _seriHandler: SocketSeriHandlerService;
  _userHandler: SocketUserHandlerService;
  _backupHandler: SocketBackupHandlerService;

  private get seriHandler() {
    return this._seriHandler;
  }

  private get userHandler() {
    return this._userHandler;
  }

  private get backupHandler() {
    return this._backupHandler;
  }

  _socketUserManager: SocketUserManager;

  private get socketUserManager() {
    return this._socketUserManager;
  }

  private constructor(server: Server) {
    this._server = server;
    this._seriHandler = new SocketSeriHandlerService(server);
    this._userHandler = new SocketUserHandlerService(this.server);
    this._socketUserManager = new SocketUserManager(server);
    this._backupHandler = new SocketBackupHandlerService(this.server);
  }

  public initHandler() {
    this.initClientHandler();
  }

  public passToHandler(event: IWorkerEvent<ISocketData<unknown>>) {
    const payload = event.payload;
    switch (event.payload.type) {
      /**
       * Seri
       */
      case ESocketEventServer.NEW_SERI_DATA:
      case ESocketEventServer.A_SERI_CREATED:
      case ESocketEventServer.A_SERI_REMOVED:
      case ESocketEventServer.A_SERI_UPDATED:
      case ESocketEventServer.A_SERI_REMOVED: {
        this.seriHandler.handle(payload.type, payload.data);
        break;
      }

      /**
       * User
       */
      case ESocketEventServer.AN_USER_CREATED:
      case ESocketEventServer.AN_USER_REMOVED:
      case ESocketEventServer.AN_USER_CHANGED:
      case ESocketEventServer.AN_ACCOUNT_REQUEST_CREATED:
      case ESocketEventServer.AN_ACCOUNT_REQUEST_APPROVED:
      case ESocketEventServer.AN_ACCOUNT_REQUEST_REMOVED: {
        this.userHandler.handle(payload.type, payload.data);
        break;
      }

      /**
       * Backup
       */
      case ESocketEventServer.A_BACKUP_CREATED:
      case ESocketEventServer.A_BACKUP_CANCELED:
      case ESocketEventServer.A_BACKUP_RUNNING:
      case ESocketEventServer.A_BACKUP_SUCCESS:
      case ESocketEventServer.A_BACKUP_ERROR:
      case ESocketEventServer.A_BACKUP_DETAIL:
      case ESocketEventServer.A_BACKUP_PENDING:
      case ESocketEventServer.A_BACKUP_REMOVED: {
        this.backupHandler.handle(payload.type, payload.data);
        break;
      }
    }
  }

  private initClientHandler() {
    const logger = LoggerService.instance;
    const io = this.server;
    io.on("connection", (socket) => {
      const authContext = socket.data?.authContext as ITokenPayload | undefined;
      logger.info(`[SOCKET] Client ${authContext?._id} connected`);

      this.socketUserManager.onSocketConnect(socket);

      // Ping admins
      socket
        .to(SOCKET_CHANNEL.MANAGE_USER_ALL)
        .emit(ESocketEventServer.AN_USER_ONLINE, {
          userId: authContext?._id,
          socketId: socket.id,
        });

      // Join channels
      const { role, _id } = authContext ?? {};
      if (role != null && _id != null) {
        socket.join(SOCKET_CHANNEL.ALL);
        socket.join(SOCKET_CHANNEL.USER_ONE(_id));
        socket.join(SOCKET_CHANNEL.IP_ONE(socket.handshake.address));
        socket.join(SOCKET_CHANNEL.SOCKET_ONE(_id, socket.id));

        // Based on role
        switch (role) {
          case EUserRole.ADMIN:
            socket.join(SOCKET_CHANNEL.ADMIN_ALL);
            break;
          case EUserRole.USER:
            socket.join(SOCKET_CHANNEL.USER_ALL);
            break;
        }
      }

      socket.on("message", (data) => {
        const id = socket.data?.authContext._id;
        logger.info(`[SOCKET] Client ${id} send message`, data);
      });

      socket.emit("message", "Hello from sever!");

      socket.on("disconnect", () => {
        const id = socket.data?.authContext._id;
        logger.info(`[SOCKET] Client ${id} disconnected`);

        this.socketUserManager.onSocketDisconnect(socket);

        // Ping admins
        socket
          .to(SOCKET_CHANNEL.MANAGE_USER_ALL)
          .emit(ESocketEventServer.AN_USER_OFFLINE, {
            userId: authContext?._id,
            socketId: socket.id,
          });
      });

      /**
       * Advance listeners
       */
      this.initClientRequestHandler(socket);
    });

    io.on(EServerSideEvent.LOGOUT_USER, (userId: string) => {
      this.handleLogoutUser(userId);
    });
  }

  private async handleLogoutUser(userId: string) {
    const sockets = await this.server
      .in(SOCKET_CHANNEL.USER_ONE(userId))
      .fetchSockets();
    sockets.forEach((sk) => {
      const skAuthContext = sk.data?.authContext as ITokenPayload | undefined;
      // Logout all user that not an admin
      if (skAuthContext == null || skAuthContext.role !== EUserRole.ADMIN) {
        sk.emit(ESocketEventServer.FORCE_LOGOUT);
        sk.disconnect();
      }
    });
  }

  private initClientRequestHandler(socket: Socket) {
    const logger = LoggerService.instance;

    /**
     * Get the connection status of users
     */
    socket.on(
      ESocketEventClient.GET_USERS_CONNECTED_STATUS,
      async (callback) => {
        const authContext = socket.data?.authContext as
          | ITokenPayload
          | undefined;
        const { role, _id } = authContext ?? {};
        if (role === EUserRole.ADMIN && _id != null) {
          const data = await this.socketUserManager.getAllData();
          if (typeof callback === "function") {
            callback(data);
          } else {
            socket.emit(ESocketEventServer.RES_USERS_CONNECTED_STATUS, data);
          }
        }
      }
    );

    socket.on(ESocketEventClient.REQ_LOGOUT_USER, async (userId: string) => {
      const authContext = socket.data?.authContext as ITokenPayload | undefined;
      const { role } = authContext ?? {};
      if (role === EUserRole.ADMIN) {
        this.handleLogoutUser(userId);
        this.server.serverSideEmit(EServerSideEvent.LOGOUT_USER, userId);
      }
    });

    // Join channel
    socket.on(ESocketEventClient.JOIN_CHANNEL, (chanel: string) => {
      socket.join(chanel);
      const id = socket.data?.authContext._id;
      logger.info(`[SOCKET] Client ${id} join room ${chanel}`);
    });

    // Leave channel
    socket.on(ESocketEventClient.LEAVE_CHANNEL, (chanel: string) => {
      socket.leave(chanel);
      const id = socket.data?.authContext._id;
      logger.info(`[SOCKET] Client ${id} leave room ${chanel}`);
    });
  }

  private static _instance: SocketService | null;

  public static getInstance(server?: Server) {
    if (server == null && SocketService._instance == null) {
      throw new Error("Socket is not initiated");
    }
    if (server != null) {
      SocketService._instance ??= new SocketService(server);
    }

    return SocketService._instance!;
  }
}
