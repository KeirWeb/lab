import { pool, searchPool } from "../db.js";

export type Note = {
  id: number;
  body: string;
  title: string | null;
  created_at: Date;
};

export type NoteSearch = {
  note_id: number;
  title: string;
};

export type NoteOutbox = {
  id: number;
  note_id: number;
  title: string;
  created_at: Date;
};

export async function listNotes(): Promise<Note[]> {
  const { rows } = await pool.query<Note>(
    "select id, body, coalesce(title, body) as title, created_at from notes order by id limit 50",
  );
  return rows;
}

export async function searchNotes(query: string): Promise<NoteSearch[]> {
  const { rows } = await searchPool.query<NoteSearch>(
    "select note_id, title from note_search where tsv @@ plainto_tsquery('simple', $1) limit 50",
    [query],
  );

  return rows;
}

export async function createNote(body: string): Promise<Note> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query<Note>(
      "insert into notes (body, title) values ($1, $1) returning id, body, title, created_at",
      [body],
    );

    const note = rows[0];

    if (!note) {
      throw new Error("insert returned no row");
    }

    await client.query<NoteOutbox>(
      "insert into note_outbox (note_id, title) values ($1, $2)",
      [note.id, note.title],
    );

    await client.query("COMMIT");

    return note;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  // const { rowCount } = await searchPool.query<NoteSearch>(
  //   "insert into note_search (note_id, title) values ($1, $2)",
  //   [note.id, note.title],
  // );
  // if (rowCount !== 1) {
  //   throw new Error("insert into note_search returned no row");
  // }

  // return note;
}
