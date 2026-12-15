import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb } from "./config/db";
import { env } from "./config/env";
import { UserModel } from "./models/user.model";

async function seed() {
  await connectDb();
  const exists = await UserModel.exists({ email: env.SEED_EMAIL });
  if (exists) {
    console.log("Seed user already exists");
  } else {
    await UserModel.create({
      name: "Demo Admin",
      email: env.SEED_EMAIL,
      passwordHash: await bcrypt.hash(env.SEED_PASSWORD, 12),
    });
    console.log(`Seed user created: ${env.SEED_EMAIL}`);
  }
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});