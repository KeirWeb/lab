import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required");
}

const searchConnectionString = process.env.DATABASE_URL_SEARCH;
if (!searchConnectionString) {
  throw new Error("DATABASE_URL_SEARCH is required");
}

export const pool = new Pool({ connectionString });
export const searchPool = new Pool({
  connectionString: searchConnectionString,
});
