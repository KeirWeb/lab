export type Note = {
  id: number;
  body: string;
  title: string | null;
  created_at: string;
};

async function readError(res: Response): Promise<string> {
  const text = (await res.text()).trim();
  return text || `${res.status} ${res.statusText}`;
}

export async function listNotes(): Promise<Note[]> {
  const res = await fetch("/api/notes");
  if (!res.ok) {
    throw new Error(await readError(res));
  }
  return (await res.json()) as Note[];
}

export type NoteSearch = {
  note_id: number;
  title: string;
};

export async function searchNotes(query: string): Promise<NoteSearch[]> {
  const res = await fetch(
    `/api/notes/search?q=${encodeURIComponent(query)}`,
  );
  if (!res.ok) {
    throw new Error(await readError(res));
  }
  return (await res.json()) as NoteSearch[];
}

export async function createNote(body: string): Promise<Note> {
  const res = await fetch("/api/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body }),
  });
  if (!res.ok) {
    throw new Error(await readError(res));
  }
  return (await res.json()) as Note;
}
