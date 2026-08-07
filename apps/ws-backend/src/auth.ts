import jwt from "jsonwebtoken";
import { WS_JWT_SECRET } from "@repo/zod-validation/config";

export function verifyToken(token: string | null): { userId: string } | null {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, WS_JWT_SECRET) as { userId: string };
    return decoded;
  } catch {
    return null;
  }
}

export function getTokenFromUrl(url: string | undefined): string | null {
  if (!url) return null;
  const params = new URLSearchParams(url.split("?")[1]);
  return params.get("token");
}