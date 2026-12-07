import { prismaClient } from "@repo/db/client";

export async function getRoomIdBySlug(slug: string): Promise<number | null> {
  const room = await prismaClient.room.findUnique({ where: { slug } });
  return room?.id ?? null;
}

export async function getShapesForRoom(roomId: number) {
  const shapes = await prismaClient.shape.findMany({
    where: { roomId },
    orderBy: [{ createdAt: "asc" },{ id: "asc" }],
  });
  return shapes.map((s) => ({ userId: s.userId, shape: s.data }));
}