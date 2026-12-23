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
import { SeriDataLatestService } from "./seri-data-latest";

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

  async create(seriId: string, seriValue: string, data: ISeriData) {
    const SeriDataModel = SeriDataService.getSeriDataModel(seriValue);
    const seriData = new SeriDataModel({
      ...data,
      seri: seriId,
    });
    await seriData.save();

    this.updateLatestDataBySeri(seriId);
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

  async countData(seriValue: string, query: Pick<ISeriDataQuery, "from" | "to">) {
    const { from, to } = query;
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
    return SeriDataModel.countDocuments(filter).exec();
  }

  async removeDataByFilter(
    seri: ISeriDocument,
    query: Pick<ISeriDataQuery, "from" | "to">
  ) {
    const { from, to } = query;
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

    const model = SeriDataService.getSeriDataModel(seri.value);
    const result = await model.deleteMany(filter).exec();

    // Update latest cache immediately so Home map stops showing deleted records
    await this.updateLatestDataBySeriId(seri._id.toString());
    return result.deletedCount ?? 0;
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

    const result = await model.deleteMany({
      time: {
        $gte: from,
        $lte: to,
      },
    });

    this.updateLatestDataBySeri(seri._id.toString());
    return result;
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

  async updateLatestDataBySeri(seriId: string) {
    // Ping seri data latest service
    SeriDataLatestService.instance.setNewUpdate(seriId);
  }

  async updateLatestDataBySeriId(id: string) {
    const seri = await SeriService.instance.findById(id);
    await SeriDataLatest.deleteMany({
      seri: id,
    });
    if (seri != null) {
      const model = SeriDataService.getSeriDataModel(seri.value);
      const latestDatum = await model
        .find({
          seri: id,
        })
        .sort({ time: -1 })
        .limit(1)
        .lean()
        .exec();
      if (latestDatum.length > 0) {
        const last = latestDatum[0];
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
}

export const seriDataServiceInstance = new SeriDataService();
