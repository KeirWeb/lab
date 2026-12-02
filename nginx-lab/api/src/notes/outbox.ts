import { pool, searchPool } from "../db.js";
import type { NoteOutbox } from "./repo.js";

const BATCH = 50;
const TICK_MS = 1000;

export async function drainOutbox(): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query<NoteOutbox>(
      "select id, note_id, title from note_outbox order by id limit $1 for update skip locked",
      [BATCH],
    );

    if (rows.length === 0) {
      await client.query("COMMIT");
      return;
    }

    await searchPool.query(
      `insert into note_search (note_id, title)
			 select * from unnest($1::int[], $2::text[])
			 on conflict (note_id) do nothing `,
      [rows.map((row) => row.note_id), rows.map((row) => row.title)],
    );

    await client.query("delete from note_outbox where id = any($1::bigint[])", [
      rows.map((row) => row.id),
    ]);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export function startOutboxWorker(): void {
  let ticking = false;

  setInterval(() => {
    if (ticking) return;

    ticking = true;
    drainOutbox()
      .catch((err) => {
        console.log("outbox", err);
      })
      .finally(() => {
        ticking = false;
      });
  }, TICK_MS);
}
