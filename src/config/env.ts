import dotenv from "dotenv";

dotenv.config();

export const env = {
  baseURL: process.env.BASE_URL || "http://localhost:3000",
  apiURL: process.env.API_URL || "http://localhost:3001",
};
