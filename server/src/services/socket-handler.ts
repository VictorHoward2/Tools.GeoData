import { Server } from "socket.io";
import { ESocketEventServer, IBackupDetail, SOCKET_CHANNEL } from "../data";
import { ISeriDataExposed } from "../controllers";
import { IUserExposedSimple } from "../controllers/user";

/**
 * Handler for seri data jobs
 */
export abstract class SocketHandlerService {
  private _server: Server;

  protected get server() {
    return this._server;
  }

  constructor(server: Server) {
    this._server = server;
  }

  abstract handle<T>(type: ESocketEventServer, data: T): void;
}

export class SocketSeriHandlerService extends SocketHandlerService {
  handle<T>(type: ESocketEventServer, data: T): void {
    switch (type) {
      case ESocketEventServer.NEW_SERI_DATA: {
        const dat = data as ISeriDataExposed;
        /**
         * Emit event to room: all and seriId
         */
        this.server.to(SOCKET_CHANNEL.SERI_DATA_ALL).emit(type, data);
        this.server.to(SOCKET_CHANNEL.SERI_DATA_ONE(dat.seri)).emit(type, data);
        break;
      }
      case ESocketEventServer.A_SERI_CREATED:
      case ESocketEventServer.A_SERI_REMOVED:
      case ESocketEventServer.A_SERI_UPDATED: {
        /**
         * Emit event to room: all and seriId
         */
        this.server.to(SOCKET_CHANNEL.MANAGE_SERI_ALL).emit(type, data);
        break;
      }
    }
  }
}

export class SocketUserHandlerService extends SocketHandlerService {
  handle<T>(type: ESocketEventServer, data: T): void {
    switch (type) {
      case ESocketEventServer.AN_USER_CREATED:
      case ESocketEventServer.AN_USER_REMOVED:
      case ESocketEventServer.AN_USER_CHANGED: {
        this.server.to(SOCKET_CHANNEL.MANAGE_USER_ALL).emit(type, data);
        this.server
          .to(SOCKET_CHANNEL.USER_ONE((data as IUserExposedSimple)._id))
          .emit(ESocketEventServer.SELF_USER_CHANGED, data);
        break;
      }
      case ESocketEventServer.AN_ACCOUNT_REQUEST_CREATED:
      case ESocketEventServer.AN_ACCOUNT_REQUEST_REMOVED:
      case ESocketEventServer.AN_ACCOUNT_REQUEST_APPROVED: {
        this.server
          .to(SOCKET_CHANNEL.MANAGE_ACCOUNT_REQUEST_ALL)
          .emit(type, data);
        break;
      }
    }
  }
}

export class SocketBackupHandlerService extends SocketHandlerService {
  handle<T>(type: ESocketEventServer, data: T): void {
    switch (type) {
      case ESocketEventServer.A_BACKUP_CREATED:
      case ESocketEventServer.A_BACKUP_CANCELED:
      case ESocketEventServer.A_BACKUP_RUNNING:
      case ESocketEventServer.A_BACKUP_SUCCESS:
      case ESocketEventServer.A_BACKUP_ERROR:
      case ESocketEventServer.A_BACKUP_PENDING:
      case ESocketEventServer.A_BACKUP_REMOVED: {
        this.server.to(SOCKET_CHANNEL.MANAGE_BACKUP_ALL).emit(type, data);
        break;
      }
      case ESocketEventServer.A_BACKUP_DETAIL: {
        const { backupId, detail } = data as {
          backupId: string;
          detail: IBackupDetail;
        };
        this.server
          .to(SOCKET_CHANNEL.MANAGE_BACKUP_ONE_DETAILS(backupId))
          .emit(type, detail);
        break;
      }
    }
  }
}
