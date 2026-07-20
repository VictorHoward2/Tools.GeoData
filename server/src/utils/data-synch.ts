import EventEmitter from "events";
import cluster from "cluster";
import { EWorkerEventAction, IWorkerEvent } from "../data";

export interface IDataSynchOptions<Data> {
  uuid: string;
  def?: Data;
  defaultSynch?: boolean;
}

export interface IDataSynchProcessEvent<Data> {
  uuid: string;
  data: Data | null;
  ver: number;

  /**
   * Up: worker up data to master
   * Down: master down data to worker
   */
  method: "up" | "dow";
}

export class DataSynch<Data> extends EventEmitter {
  private _data: Data | null;
  private _uuid: string;
  private _ver: number;

  public get uuid() {
    return this._uuid;
  }
  public get ver() {
    return this._ver;
  }
  public get data() {
    return this._data;
  }

  constructor({ uuid, def, defaultSynch }: IDataSynchOptions<Data>) {
    super();

    this._data = def ?? null;
    this._uuid = uuid;
    this._ver = -1;

    if (cluster.isPrimary) {
      this.initOnMaster();
    } else {
      this.initOnWorker();
      if (defaultSynch !== false) {
        this.requestSync();
      }
    }
  }

  private initOnMaster() {
    ++this._ver;
    const workerDict = cluster.workers ?? {};
    for (const workerId in workerDict) {
      const worker = workerDict[workerId];
      if (worker != null) {
        worker.on("message", (data) => {
          if (typeof data !== "object" && data.action == null) return;

          const event = data as IWorkerEvent<unknown>;
          if (event.action !== EWorkerEventAction.DATA_SYNCH) return;

          const dataEvent = event as IWorkerEvent<IDataSynchProcessEvent<Data>>;

          const { data: rData, uuid, ver, method } = dataEvent.payload;
          if (uuid === this._uuid) {
            switch (method) {
              /**
               * Worker up data, check version and synch to other worker
               */
              case "up": {
                if (ver > this._ver) {
                  this._data = rData;
                  this._ver = ver;
                  this.emit("synched", this);
                  for (const sWorkerId in workerDict) {
                    if (sWorkerId === workerId) continue;

                    const sWorker = workerDict[sWorkerId];
                    if (sWorker != null) {
                      const event: IWorkerEvent<IDataSynchProcessEvent<Data>> =
                        {
                          pid: process.pid,
                          action: EWorkerEventAction.DATA_SYNCH,
                          payload: {
                            data: this._data,
                            method: "dow",
                            uuid: this._uuid,
                            ver: this._ver,
                          },
                        };
                      sWorker.send(event);
                    }
                  }
                }
              }
              case "dow": {
                const event: IWorkerEvent<IDataSynchProcessEvent<Data>> = {
                  pid: process.pid,
                  action: EWorkerEventAction.DATA_SYNCH,
                  payload: {
                    data: this._data,
                    method: "dow",
                    uuid: this._uuid,
                    ver: this._ver,
                  },
                };
                worker.send(event);
              }
            }
            this._data = rData;
          }
        });
      }
    }
  }

  private initOnWorker() {
    process.on("message", (data: any) => {
      if (!data || typeof data !== "object" || data.action == null) return;

      const event = data as IWorkerEvent<unknown>;
      if (event.action !== EWorkerEventAction.DATA_SYNCH) return;

      const dataEvent = event as IWorkerEvent<IDataSynchProcessEvent<Data>>;

      const { data: rData, uuid, ver } = dataEvent.payload;
      if (uuid === this._uuid && ver > this._ver) {
        this._data = rData;
        this._ver = ver;
        this.emit("synched", this);
      }
    });
  }

  private requestSync() {
    if (process.send) {
      const event: IWorkerEvent<IDataSynchProcessEvent<Data>> = {
        pid: process.pid,
        action: EWorkerEventAction.DATA_SYNCH,
        payload: {
          data: this._data,
          method: "dow",
          uuid: this._uuid,
          ver: this._ver,
        },
      };
      process.send(event);
    }
  }

  private sendSync() {
    if (cluster.isPrimary) {
      const event: IWorkerEvent<IDataSynchProcessEvent<Data>> = {
        pid: process.pid,
        action: EWorkerEventAction.DATA_SYNCH,
        payload: {
          data: this._data,
          method: "dow",
          uuid: this._uuid,
          ver: this._ver,
        },
      };
      const workerDict = cluster.workers ?? {};
      for (const workerId in workerDict) {
        const worker = workerDict[workerId];
        if (worker != null) {
          worker.send(event);
        }
      }
    } else {
      const event: IWorkerEvent<IDataSynchProcessEvent<Data>> = {
        pid: process.pid,
        action: EWorkerEventAction.DATA_SYNCH,
        payload: {
          data: this._data,
          method: "up",
          uuid: this._uuid,
          ver: this._ver,
        },
      };
      process.send && process.send(event);
    }
  }

  public updateSync(exe: (data: Data | null, source: DataSynch<Data>) => void) {
    exe(this._data, this);
    ++this._ver;
    this.sendSync();
  }
}
