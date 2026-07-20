import { ISeri, ISeriData } from "../data";
import { SeriService } from "./seri";
import { seriDataServiceInstance } from "./seri-data";

export interface IRestoreSeriDataOptions {
  /**
   * Delete all data in time range of data before insert them
   */
  delete?: boolean;
  /**
   * Merge data when time is existed
   */
  merge?: boolean;

  /**
   * Create seri if not found
   */
  initSeri?: boolean;
}

export interface IRestoreSeriOptions {
  /**
   * Merge data when time is existed
   */
  merge?: boolean;
}

export interface IRestoreAnalyze {
  insert: number;
  update: number;
  delete: number;
  reject: number;
}

const RESTORE_CHUNK_SIZE = 12000;

export class RestoreService {
  async restoreAllSeriData(
    data: ISeriData[],
    options: IRestoreSeriDataOptions
  ) {
    const seriValueToData: Record<string, ISeriData[]> = {};
    for (const d of data) {
      (seriValueToData[d.seri] ??= []).push(d);
    }
    for (const data of Object.values(seriValueToData)) {
      data.sort((d1, d2) => d1.time.getTime() - d2.time.getTime());
    }

    const analyze: IRestoreAnalyze = {
      delete: 0,
      insert: 0,
      update: 0,
      reject: 0,
    };
    for (const [seriValue, data] of Object.entries(seriValueToData)) {
      const ana = await this.restoreSeriDataBySeriValue(
        seriValue,
        data,
        options
      );
      analyze.delete += ana.delete;
      analyze.insert += ana.insert;
      analyze.update += ana.update;
      analyze.reject += ana.reject;
    }
    return analyze;
  }

  async restoreSeriDataBySeriValue(
    seriValue: string,
    data: ISeriData[],
    options: IRestoreSeriDataOptions
  ): Promise<IRestoreAnalyze> {
    if (data.length <= 0) return { delete: 0, insert: 0, update: 0, reject: 0 };

    const analyze: IRestoreAnalyze = {
      delete: 0,
      insert: 0,
      update: 0,
      reject: 0,
    };

    let seriDB = await SeriService.instance.getSeri(seriValue);
    /**
     * Check seri exist
     */
    if (options.initSeri) {
      seriDB = await SeriService.instance.getOrCreate(seriValue);
    } else {
      if (seriDB == null) {
        analyze.reject += data.length;
        return analyze;
      }
    }

    /**
     * Check delete option
     */
    if (options.delete && data.length > 0) {
      // Delete seri data
      const anaDel =
        await seriDataServiceInstance.removeAllBySeriValueAndTimeRange(
          seriDB,
          data[0].time,
          data[data.length - 1].time
        );

      analyze.delete += anaDel.deletedCount;
    }

    // Delete latest
    if (data.length > 0) {
      await seriDataServiceInstance.removeLatestBySeriIdAndTimeRange(
        seriDB,
        data[0].time,
        data[data.length - 1].time
      );
    }

    /**
     * Bulk insert/merge
     */
    for (let i = 0; i < data.length; ) {
      const chunkData = data.slice(i, i + RESTORE_CHUNK_SIZE);
      if (options.merge) {
        const ana = await seriDataServiceInstance.bulkMergeData(
          seriDB,
          chunkData
        );
        analyze.delete += ana.deletedCount;
        analyze.insert += ana.upsertedCount;
        analyze.update += ana.modifiedCount;
      } else {
        await seriDataServiceInstance.bulkInsertData(seriDB, chunkData);
        analyze.insert += chunkData.length;
      }

      i += RESTORE_CHUNK_SIZE;
    }

    await seriDataServiceInstance.updateLatestDataBySeri(seriDB);

    return analyze;
  }

  async restoreAllSeri(
    data: ISeri[],
    options: IRestoreSeriOptions
  ): Promise<IRestoreAnalyze> {
    if (data.length <= 0) return { delete: 0, insert: 0, update: 0, reject: 0 };

    const analyze: IRestoreAnalyze = {
      delete: 0,
      insert: 0,
      update: 0,
      reject: 0,
    };

    for (let i = 0; i < data.length; ) {
      const chunkData = data.slice(i, i + RESTORE_CHUNK_SIZE);
      if (options.merge) {
        const ana = await SeriService.instance.bulkMerge(chunkData);
        analyze.delete += ana.deletedCount;
        analyze.insert += ana.upsertedCount;
        analyze.update += ana.modifiedCount;
      } else {
        await SeriService.instance.bulkInsert(chunkData);
        analyze.insert += chunkData.length;
      }

      i += RESTORE_CHUNK_SIZE;
    }

    return analyze;
  }
}

export const restoreServiceInstance = new RestoreService();
