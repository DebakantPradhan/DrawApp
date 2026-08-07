import { prismaClient } from "@repo/db/client";

export async function getRoomIdBySlug(slug: string): Promise<number | null> {
  const room = await prismaClient.room.findUnique({ where: { slug } });
  return room?.id ?? null;
}