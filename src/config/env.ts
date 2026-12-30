import dotenv from "dotenv";

dotenv.config();

export const env = {
  baseURL: process.env.BASE_URL || "http://localhost:3000",
  apiURL: process.env.API_URL || "http://localhost:3001",
};

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Thiếu biến môi trường ${name}`);
  return value;
}

export const accounts = {
  user: { email: required('USER_EMAIL'), password: required('USER_PASSWORD') },
  admin: { email: required('ADMIN_EMAIL'), password: required('ADMIN_PASSWORD') },
};
