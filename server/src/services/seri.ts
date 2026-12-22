import {
  EHttpResponseCode,
  EInternalErrorCode,
  InternalError,
  ISeri,
  ITokenPayload,
  ResourceNotFoundError,
} from "../data";
import { ISeriDocument, IUserDocument, Seri } from "../db/model";
import { seriDataServiceInstance } from "./seri-data";
import { SeriDataLatestService } from "./seri-data-latest";

export class SeriService {
  private _valueToSeri: Record<string, ISeriDocument>;

  private get valueToSeri() {
    return this._valueToSeri;
  }

  private addSeri(seri: ISeriDocument) {
    this._valueToSeri[seri.value] = seri;
  }

  private deleteSeri(seri: ISeriDocument) {
    if (this.valueToSeri[seri.value] != null) {
      delete this.valueToSeri[seri.value];
    }
  }

  private constructor() {
    this._valueToSeri = {};
  }

  async getSeri(seri: string, useCache = true) {
    if (useCache) {
      const snapSeri = this.valueToSeri[seri];
      if (snapSeri != null) {
        return snapSeri;
      }
    }

    const seriDB = await Seri.findOneBySeri(seri);
    if (seriDB != null) {
      this.addSeri(seriDB);
    }
    return seriDB;
  }

  async createSeri(data: ISeri, auth?: ITokenPayload) {
    const seri = new Seri(data);
    if (auth != null) {
      seri.createdBy = auth._id;
      seri.updatedBy = auth._id;
    }

    await seri.save();
    this.addSeri(seri);
    return seri;
  }

  async getOrCreate(data: string | ISeri, auth?: ITokenPayload) {
    const seri = typeof data === "string" ? data : data.value;
    const seriDB = await this.getSeri(seri, false);
    if (seriDB != null) {
      return seriDB;
    }
    const cData: ISeri =
      typeof data === "string"
        ? { value: data, unit: null, phone: null }
        : data;
    return this.createSeri(cData, auth);
  }

  async getAll() {
    return Seri.find().exec();
  }

  async update(seri: string, data: ISeri, auth: ITokenPayload) {
    const seriDB = await this.getSeri(seri);
    if (seriDB == null) {
      throw new ResourceNotFoundError({
        message: `No seri with id ${seri} found`,
        errCode: EInternalErrorCode.NO_SERI_VALUE_FOUND,
      });
    }

    // update data
    seriDB.value = data.value;
    seriDB.phone = data.phone;
    seriDB.unit = data.unit;
    seriDB.updatedAt = new Date();
    seriDB.updatedBy = auth._id;

    return seriDB.save();
  }

  private static _instance: SeriService | null = null;
  public static get instance() {
    return (SeriService._instance ??= new SeriService());
  }

  async search(seri: string) {
    const query = seri
      ? Seri.find({
          value: { $regex: new RegExp(`^${seri}`, "i") },
        })
      : Seri.find();
    return query
      .populate<{
        createdBy?: IUserDocument | null;
        updatedBy?: IUserDocument | null;
      }>("createdBy updatedBy")
      .exec();
  }

  async removeSeri(seri: string, removeData?: boolean) {
    const seriDB = await this.getSeri(seri);
    if (seriDB == null) {
      throw new InternalError({
        code: EHttpResponseCode.RESOURCE_NOT_EXISTED,
        message: `No seri with value ${seri} found`,
        errCode: EInternalErrorCode.NOT_FOUND,
      });
    }
    const removed = await seriDB.deleteOne();
    this.deleteSeri(seriDB);

    if (removeData) {
      seriDataServiceInstance.removeAllBySeri(seriDB.value);
      SeriDataLatestService.instance.setNewUpdate(removed._id.toString());
    }

    return removed;
  }

  async getDetailSeri(seri: string) {
    const seriDB = await Seri.findOne({ value: seri })
      .populate<{
        createdBy?: IUserDocument | null;
        updatedBy?: IUserDocument | null;
      }>("createdBy updatedBy")
      .exec();
    return seriDB;
  }

  async findAllValues() {
    const docs = await Seri.find().select("value").lean().exec();
    return docs.map((doc) => doc.value);
  }

  async bulkInsert(data: ISeri[]) {
    return Seri.insertMany(data.map((d) => new Seri(d)));
  }

  async bulkMerge(data: ISeri[]) {
    const bulkOps = data.map((d) => ({
      updateOne: {
        filter: { value: d.value },
        update: {
          $set: {
            unit: d.unit,
            phone: d.phone,
          },
        },
        upsert: true,
      },
    }));

    return Seri.bulkWrite(bulkOps);
  }

  async findById(id: string) {
    return Seri.findById(id);
  }
}
