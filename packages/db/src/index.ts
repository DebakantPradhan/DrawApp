// import { PrismaClient } from '../generated/prisma/client.js';


// const g = globalThis as unknown as { prisma?: PrismaClient };
// export const prismaClient = g.prisma ?? new PrismaClient();
// if (process.env.NODE_ENV !== "production") g.prisma = prismaClient;

import "dotenv/config"
import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

const g = globalThis as unknown as { prisma?: PrismaClient };
export const prismaClient = g.prisma ?? new PrismaClient({ adapter });
if (process.env.NODE_ENV !== "production") g.prisma = prismaClient;