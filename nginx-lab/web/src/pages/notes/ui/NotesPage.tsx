import { useEffect, useState, type FormEvent } from "react";
import {
  createNote,
  listNotes,
  searchNotes,
  type Note,
  type NoteSearch,
} from "@/shared/api";

const SEARCH_DEBOUNCE_MS = 300;

export function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [hits, setHits] = useState<NoteSearch[] | null>(null);
  const [body, setBody] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listNotes()
      .then((items) => {
        if (!cancelled) {
          setNotes(items);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "не удалось загрузить заметки");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = body.trim();
    if (!text || saving) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const note = await createNote(text);
      setNotes((current) => [...current, note]);
      setBody("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "не удалось сохранить");
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const text = query.trim();
    if (!text) {
      setHits(null);
      setSearching(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setSearching(true);
      setError(null);
      searchNotes(text)
        .then((items) => {
          if (!cancelled) {
            setHits(items);
          }
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : "не удалось найти");
          }
        })
        .finally(() => {
          if (!cancelled) {
            setSearching(false);
          }
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  return (
    <main>
      <h1>Заметки</h1>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Поиск по индексу"
        aria-label="Поиск по индексу"
      />
      {searching ? <p>Ищем…</p> : null}
      {hits ? (
        <section>
          <h2>Результаты поиска</h2>
          {hits.length === 0 ? <p>Ничего не найдено</p> : null}
          <ul>
            {hits.map((hit) => (
              <li key={hit.note_id}>{hit.title}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <form onSubmit={onSubmit}>
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Текст заметки"
          rows={4}
          required
        />
        <button type="submit" disabled={saving || body.trim().length === 0}>
          {saving ? "Сохранение…" : "Добавить"}
        </button>
      </form>
      {error ? <p className="error">{error}</p> : null}
      {loading ? <p>Загрузка…</p> : null}
      {!loading && notes.length === 0 && !error ? <p>Пока нет заметок</p> : null}
      <ul>
        {notes.map((note) => (
          <li key={note.id}>
            {note.title ? <strong>{note.title}</strong> : null}
            <p>{note.body}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
