import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, ".env") });

export const env = {
  baseURL: process.env.BASE_URL || "http://localhost:3000",
};
