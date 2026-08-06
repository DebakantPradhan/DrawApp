// apps/http-backend/src/index.ts
import express from "express";
import { authMiddleware, AuthedRequest } from "./middleware.js";
import { prismaClient } from "@repo/db/client";
import { CreateRoomSchema } from "@repo/zod-validation";

const app = express();
app.use(express.json());

app.post("/room", authMiddleware, async (req: AuthedRequest, res) => {
  const parsed = CreateRoomSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(parsed.error.flatten());

  const room = await prismaClient.room.create({
    data: { slug: parsed.data.slug, adminId: req.userId! }, // adminId now, not ownerId
  });
  res.json({ roomId: room.id }); // number now, not string
});

app.get("/room/:slug", async (req, res) => {
  const room = await prismaClient.room.findUnique({ where: { slug: req.params.slug } });
  if (!room) return res.status(404).json({ error: "Room not found" });
  res.json({ room });
});

app.listen(3001, () => console.log("http-backend on 3001"));