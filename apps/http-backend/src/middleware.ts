// apps/http-backend/src/middleware.ts
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { WS_JWT_SECRET } from "@repo/zod-validation/config";

export interface AuthedRequest extends Request {
  userId?: string;
}

export function authMiddleware(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "No token" });
  try {
    req.userId = (jwt.verify(token, WS_JWT_SECRET) as any).sub;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}