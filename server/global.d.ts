declare namespace Express {
  export interface Request {
    authContext: {
      _id: string;
      role: number;
      validAt: number;
    };
  }
}
