import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required");
}

const searchConnectionString = process.env.DATABASE_URL_SEARCH;
if (!searchConnectionString) {
  throw new Error("DATABASE_URL_SEARCH is required");
}

const pool = new Pool({ connectionString });
const searchPool = new Pool({
  connectionString: searchConnectionString,
});

const BATCH = 1000;

type NoteRow = { id: number; title: string };

async function backfillSearch() {
  let afterId = 0;
  let inserted = 0;

  while (true) {
    const { rows } = await pool.query<NoteRow>(
      "select id, title from notes where id > $1 order by id limit $2",
      [afterId, BATCH],
    );
    if (rows.length === 0) {
      break;
    }

    const { rowCount } = await searchPool.query(
      `insert into note_search (note_id, title)
       select * from unnest($1::bigint[], $2::text[])
       on conflict (note_id) do nothing`,
      [rows.map((row) => row.id), rows.map((row) => row.title)],
    );
    inserted += rowCount ?? 0;
    afterId = rows[rows.length - 1]!.id;
    console.log(`through id ${afterId}, inserted ${rowCount}`);
  }

  console.log(`done, inserted ${inserted}`);
}

try {
  await backfillSearch();
} finally {
  await pool.end();
  await searchPool.end();
}
