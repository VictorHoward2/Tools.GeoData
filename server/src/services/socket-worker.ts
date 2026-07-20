import { ESocketEventServer, EWorkerEventAction, IWorkerEvent } from "../data";
import { SocketService } from "./socket";

export interface ISocketData<T> {
  type: ESocketEventServer;
  data: T;
}

export class SocketWorkerService {
  private constructor() {}

  public send<T>(type: ESocketEventServer, data: T) {
    const event: IWorkerEvent<ISocketData<T>> = {
      pid: process.pid,
      action: EWorkerEventAction.SOCKET,
      payload: {
        data,
        type,
      },
    };

    // Revised to use adapter, so no need to pass to master process
    SocketService.getInstance().passToHandler(event);
  }

  private static _instance: SocketWorkerService;
  public static get instance() {
    return (SocketWorkerService._instance ??= new SocketWorkerService());
  }
}
