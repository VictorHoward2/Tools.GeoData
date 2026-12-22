import { clusterUtils } from "../utils";
import { EWorkerEventAction } from "../data";
import { LoggerService } from "./logger";
import { seriDataServiceInstance } from "./seri-data";
import { ENV } from "../config";

interface ISeriId {
  id: string;
}

export class SeriDataLatestService {
  private static _instance: SeriDataLatestService;

  public static get instance() {
    return (SeriDataLatestService._instance ??= new SeriDataLatestService());
  }

  private _newSeriIdToUpdateTime: Record<string, number>;
  private _lastSeriIdToUpdateTime: Record<string, number>;
  private _interval: NodeJS.Timeout | null;
  private _isRunning: boolean;
  private _isMain: boolean;

  constructor() {
    this._newSeriIdToUpdateTime = {};
    this._lastSeriIdToUpdateTime = {};
    this._isRunning = false;
    this._interval = null;
    this._isMain = false;
  }

  setNewUpdate(seriId: string) {
    if (this.isMain) {
      this.newSeriIdToUpdateTime[seriId] = Date.now();
    } else {
      // Emit event to all others workers
      clusterUtils.emitMessage<ISeriId>(
        EWorkerEventAction.SERI_DATA_LATEST,
        {
          id: seriId,
        },
        { recursive: true }
      );
    }
  }

  /**
   * Setup
   */
  setup() {
    // Listen message update seri data
    clusterUtils.listenMessage<ISeriId>(
      EWorkerEventAction.SERI_DATA_LATEST,
      (data) => {
        if (this.isMain) {
          this.setNewUpdate(data.payload.id);
        }
      }
    );
    return this;
  }

  startInterval() {
    // Only main process should handle the interval
    this._isMain = true;

    LoggerService.instance.info("Start service to update latest seri data");

    const logger = LoggerService.instance;
    this.interval = setInterval(async () => {
      if (this.isRunning) {
        return;
      }

      this.isRunning = true;
      const cpyNewMap = {
        ...this.newSeriIdToUpdateTime,
      };
      const cpyLatestMap = {
        ...this.latestSeriIdToUpdateTime,
      };

      const updateIds: string[] = [];
      for (const [id, newTime] of Object.entries(cpyNewMap)) {
        const latestTime = cpyLatestMap[id];
        if (latestTime == null || latestTime < newTime) {
          updateIds.push(id);
        }
      }

      for (const id of updateIds) {
        try {
          await seriDataServiceInstance.updateLatestDataBySeriId(id);
          this.latestSeriIdToUpdateTime[id] = cpyNewMap[id];
        } catch (error) {
          logger.error(
            `An error occurred while update latest record of seri ${id}`
          );
        }
      }
      this.isRunning = false;
    }, ENV.LATEST_DATE_UPDATE_INTERVAL);
  }

  stopInterval() {
    if (this.interval != null) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  get interval(): NodeJS.Timeout | null {
    return this._interval;
  }

  set interval(interval: NodeJS.Timeout | null) {
    this._interval = interval;
  }

  get newSeriIdToUpdateTime() {
    return this._newSeriIdToUpdateTime;
  }

  get latestSeriIdToUpdateTime() {
    return this._lastSeriIdToUpdateTime;
  }

  get isRunning() {
    return this._isRunning;
  }

  set isRunning(val: boolean) {
    this._isRunning = val;
  }

  get isMain() {
    return this._isMain;
  }
}
