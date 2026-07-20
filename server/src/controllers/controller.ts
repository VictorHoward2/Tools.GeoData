import { Response } from "express";
import * as msgpack from "@msgpack/msgpack";

export abstract class Controller {
  static sendJsonData(res: Response, data: unknown) {
    return res.status(200).json({
      data: data,
    });
  }

  static sendMsgPackData(res: Response, data: unknown) {
    const encoded = msgpack.encode(data);
    res.setHeader("Content-Type", "application/msgpack");
    return res.send(Buffer.from(encoded));
  }
}
