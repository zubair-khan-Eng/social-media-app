import jwt, { type JwtPayload, type Secret, type SignOptions } from "jsonwebtoken";
import type { Types } from "mongoose";

export function signToken(userId: string | Types.ObjectId, secret: string, expiresIn: string): string {
  const options = { expiresIn } as SignOptions;
  return jwt.sign({ userId: String(userId) }, secret as Secret, options);
}

export function verifyToken(token: string, secret: string): { userId: string } {
  const payload = jwt.verify(token, secret as Secret) as JwtPayload & { userId?: string };
  if (!payload.userId || typeof payload.userId !== "string") {
    throw new Error("Invalid token payload");
  }
  return { userId: payload.userId };
}
