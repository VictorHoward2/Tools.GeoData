import {
  ISeriDataDocument,
  ISeriDataModel,
  ISeriDataSchema,
  ISeriDocument,
  SeriData,
  SeriDataLatest,
  SeriDataSchema,
} from "../db/model";
import { ISeriData } from "../data";
import mongoose, { FilterQuery, FlattenMaps, Types } from "mongoose";
import { SeriService } from "./seri";

export interface ISeriDataQuery {
  from?: Date;
  to?: Date;
  skip?: number;
  limit?: number;
}

export type ISeriDocOrFlat =
  | ISeriDataDocument
  | (FlattenMaps<ISeriDataSchema> & {
      _id: Types.ObjectId;
    });

export class SeriDataService {
  static getSeriDataCollectionName(seriValue: string | { value: string }) {
    return `seri-data_${
      typeof seriValue === "string" ? seriValue : seriValue.value
    }`;
  }

  static getSeriDataModel(seriValue: string): ISeriDataModel {
    const collectionName = SeriDataService.getSeriDataCollectionName(seriValue);
    return (
      mongoose.models[collectionName] ||
      mongoose.model(collectionName, SeriDataSchema, collectionName)
    );
  }

  async updateLatestData(document: ISeriDataDocument, force?: boolean) {
    const record = await SeriDataLatest.findOne({ seri: document.seri });
    if (record != null) {
      if (force || record.time.getTime() < document.time.getTime()) {
        await record.deleteOne();
      } else {
        return;
      }
    }
    const newRecord = new SeriDataLatest({
      actAlpha: document.actAlpha,
      actBeta: document.actBeta,
      actGamma: document.actGamma,
      draDose: document.draDose,
      draDoseRate: document.draDoseRate,
      latitude: document.latitude,
      longitude: document.longitude,
      mode: document.mode,
      neutron: document.neutron,
      seri: document.seri,
      time: document.time,
    });
    return newRecord.save();
  }

  async removeLatestData(seriId: string) {
    const record = await SeriDataLatest.findOne({ seri: seriId });
    if (record != null) {
      return record.deleteOne();
    }
  }

  async create(seriId: string, seriValue: string, data: ISeriData) {
    const SeriDataModel = SeriDataService.getSeriDataModel(seriValue);
    const seriData = new SeriDataModel({
      ...data,
      seri: seriId,
    });
    await seriData.save();
    await this.updateLatestData(seriData);
    return seriData;
  }

  async getData(seriValue: string, query: ISeriDataQuery) {
    const { from, to, skip = 0, limit = Number.MAX_SAFE_INTEGER } = query;

    const filter: FilterQuery<ISeriData> = {};

    if (from || to) {
      filter.time = {};
      if (from) {
        filter.time.$gte = from;
      }
      if (to) {
        filter.time.$lte = to;
      }
    }

    const SeriDataModel = SeriDataService.getSeriDataModel(seriValue);
    return SeriDataModel.find(filter)
      .sort({ time: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec();
  }

  async removeAllBySeri(seriValue: string) {
    const SeriDataModel = SeriDataService.getSeriDataModel(seriValue);

    return SeriDataModel.deleteMany({}).exec();
  }

  async getLatestRecords() {
    return SeriDataLatest.aggregate<ISeriDataDocument>([
      {
        $sort: { time: -1 },
      },
      {
        $group: {
          _id: "$seri",
          latestRecord: { $first: "$$ROOT" },
        },
      },
      {
        $replaceRoot: { newRoot: "$latestRecord" },
      },
    ]);
  }

  async findAllPartitionNames() {
    const collections = await mongoose.connection.db
      .listCollections()
      .toArray();
    return collections
      .map((col) => col.name)
      .filter((name) => name.startsWith("seri-data_"));
  }

  async findAllByTimeRange(
    from: string | number | Date,
    to: string | number | Date
  ) {
    const start = new Date(from);
    const end = new Date(to);

    const seriValues = await SeriService.instance.findAllValues();

    const collectionSet = new Set(
      seriValues.map((value) =>
        SeriDataService.getSeriDataCollectionName(value)
      )
    );
    const collectionNames = await this.findAllPartitionNames();
    const realValues = collectionNames
      .filter((collectionName) => collectionSet.has(collectionName))
      .map((collectionName) => collectionName.split("_")[1]);

    const result: (FlattenMaps<ISeriDataSchema> & {
      _id: Types.ObjectId;
    })[] = [];
    for (const value of realValues) {
      const data = await this.getData(value, {
        from: start,
        to: end,
      });
      result.push(...data);
    }

    return result;
  }

  async removeAllBySeriValueAndTimeRange(
    seri: ISeriDocument,
    from: Date,
    to: Date
  ) {
    const model = SeriDataService.getSeriDataModel(seri.value);

    await this.removeLatestBySeriIdAndTimeRange(seri, from, to);

    return model.deleteMany({
      time: {
        $gte: from,
        $lte: to,
      },
    });
  }

  async removeLatestBySeriIdAndTimeRange(
    seri: ISeriDocument,
    from: Date,
    to: Date
  ) {
    return SeriDataLatest.deleteMany({
      seri: seri._id.toString(),
      time: {
        $gte: from,
        $lte: to,
      },
    });
  }

  async bulkInsertData(seri: ISeriDocument, data: ISeriData[]) {
    const model = SeriDataService.getSeriDataModel(seri.value);
    return model.insertMany(
      data.map(
        (d) =>
          new SeriData({
            ...d,
            seri: seri._id.toString(),
          })
      )
    );
  }

  async bulkMergeData(seri: ISeriDocument, data: ISeriData[]) {
    const model = SeriDataService.getSeriDataModel(seri.value);
    const bulkOps = data.map((d) => ({
      updateOne: {
        filter: {
          time: d.time,
        },
        update: {
          $set: {
            longitude: d.longitude,
            latitude: d.latitude,
            mode: d.mode,
            draDoseRate: d.draDoseRate,
            draDose: d.draDose,
            neutron: d.neutron,
            actAlpha: d.actAlpha,
            actBeta: d.actBeta,
            actGamma: d.actGamma,
            seri: seri._id.toString(),
          },
        },
        upsert: true,
      },
    }));

    return model.bulkWrite(bulkOps as any);
  }

  async updateLatestDataBySeri(seri: ISeriDocument) {
    const model = SeriDataService.getSeriDataModel(seri.value);

    const latestDatum = await model
      .find({})
      .sort({ time: -1 })
      .limit(1)
      .lean()
      .exec();
    if (latestDatum.length > 0) {
      const last = latestDatum[latestDatum.length - 1];
      const newLatest = new SeriDataLatest({
        seri: seri._id.toString(),
        actAlpha: last.actAlpha,
        actBeta: last.actBeta,
        actGamma: last.actGamma,
        draDose: last.draDose,
        draDoseRate: last.draDoseRate,
        latitude: last.latitude,
        longitude: last.longitude,
        mode: last.mode,
        neutron: last.neutron,
        time: last.time,
      });
      await newLatest.save();
    }
  }
}

export const seriDataServiceInstance = new SeriDataService();
