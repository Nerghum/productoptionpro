import { PrismaClient } from "@prisma/client";
import { ensureDatabaseSchema } from "./lib/database.server";

declare global {
  var prismaGlobal: PrismaClient;
}

ensureDatabaseSchema();

if (process.env.NODE_ENV !== "production") {
  if (!global.prismaGlobal) {
    global.prismaGlobal = new PrismaClient();
  }
}

const prisma = global.prismaGlobal ?? new PrismaClient();

export default prisma;
