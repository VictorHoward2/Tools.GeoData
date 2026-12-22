import cluster, { Worker } from "cluster";
import EventEmitter from "events";
import { EWorkerEventAction, IWorkerEvent, IWorkerEventOptions } from "../data";
export const getWorker = (index: number) => {
  const workers = Object.values(cluster.workers ?? {});
  return workers[index] ?? null;
};

export const getWorkers = () => {
  const workers = Object.values(cluster.workers ?? {});
  return workers;
};

export class ClusterUtils extends EventEmitter {
  private static _instance: ClusterUtils;
  public static get instance() {
    return (ClusterUtils._instance ??= new ClusterUtils());
  }

  private constructor() {
    super();
    this.setup();
  }

  public emitMessage<T>(
    action: EWorkerEventAction,
    payload: T,
    options: IWorkerEventOptions
  ) {
    if (this.isMaster) {
      this.masterEmit(action, payload, options);
    } else {
      this.workerEmit(action, payload, options);
    }
  }

  public listenMessage<T>(
    action: EWorkerEventAction,
    callback: (data: IWorkerEvent<T>) => void
  ) {
    if (this.isWorker) {
      this.addMasterMessageListener(action, callback);
    } else {
      this.addWorkerMessageListener(action, callback);
    }
  }

  public removeMessage<T>(
    action: EWorkerEventAction,
    callback: (data: IWorkerEvent<T>) => void
  ) {
    if (this.isWorker) {
      this.removeMasterMessageListener(action, callback);
    } else {
      this.removeWorkerMessageListener(action, callback);
    }
  }

  private setup() {
    if (this.isMaster) {
      for (const worker of this.workers) {
        if (worker != null) {
          this.setUpWorkerOnMaster(worker);
        }
      }
      cluster.on("fork", (worker) => {
        this.setUpWorkerOnMaster(worker);
      });
    } else {
      this.setupOnWorker();
    }
  }

  get isMaster(): boolean {
    return cluster.isPrimary;
  }

  get isWorker(): boolean {
    return cluster.isWorker;
  }

  get workers() {
    const workers = Object.values(cluster.workers ?? {});
    return workers;
  }

  getWorker(index: number) {
    return this.workers[index];
  }

  /**
   * When a worker is forked
   * @param worker
   */
  private setUpWorkerOnMaster(worker: Worker) {
    console.log(
      "[CLUSTER UTIL] Manage message from worker " + worker.process.pid
    );
    worker.on("message", (data: any) => {
      if (typeof data !== "object" || data.action == null) return;
      this.emit("worker-message-" + data.action, data);

      const event = data as IWorkerEvent<unknown>;
      // Recursive => emit to all other workers
      if (event.options?.recursive) {
        for (const worker of this.workers) {
          if (worker != null && worker.process.pid !== event.pid) {
            worker.send(event);
          }
        }
      }
    });
  }

  /**
   * Set up for worker process
   */
  private setupOnWorker() {
    process.on("message", (data: any) => {
      if (typeof data !== "object" || data.action == null) return;
      this.emit("master-message-" + data.action, data);
    });
  }

  /**
   * Send message from worker to master
   * @param action
   * @param payload
   * @returns
   */
  private workerEmit<T>(
    action: EWorkerEventAction,
    payload: T,
    options: IWorkerEventOptions
  ) {
    if (process.send == null) return;
    const event: IWorkerEvent<unknown> = {
      action: action,
      pid: process.pid,
      payload: payload,
      options: options,
    };
    process.send(event);
  }

  /**
   * Send message from master to all workers
   * @param action
   * @param payload
   */
  private masterEmit<T>(
    action: EWorkerEventAction,
    payload: T,
    options: IWorkerEventOptions
  ) {
    const event: IWorkerEvent<unknown> = {
      action: action,
      pid: process.pid,
      payload: payload,
      options: options,
    };
    for (const worker of this.workers) {
      if (worker != null) {
        worker.send(event);
      }
    }
  }

  /**
   * Listen master message for worker
   * @param action
   * @param listener
   */
  private addMasterMessageListener<T>(
    action: EWorkerEventAction,
    listener: (data: IWorkerEvent<T>) => void
  ) {
    this.addListener("master-message-" + action, listener);
  }

  /**
   * Remove listen master message for worker
   * @param action
   * @param listener
   */
  private removeMasterMessageListener<T>(
    action: EWorkerEventAction,
    listener: (data: IWorkerEvent<T>) => void
  ) {
    this.removeListener("master-message-" + action, listener);
  }

  /**
   * Listen worker message for master
   * @param action
   * @param listener
   */
  private addWorkerMessageListener<T>(
    action: EWorkerEventAction,
    listener: (data: IWorkerEvent<T>) => void
  ) {
    this.addListener("worker-message-" + action, listener);
  }

  /**
   * Remove listen master message for master
   * @param action
   * @param listener
   */
  private removeWorkerMessageListener<T>(
    action: EWorkerEventAction,
    listener: (data: IWorkerEvent<T>, util: this) => void
  ) {
    this.removeListener("worker-message-" + action, listener);
  }
}

export const clusterUtils = ClusterUtils.instance;
