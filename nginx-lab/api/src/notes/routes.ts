import { Router } from "express";
import { asyncHandler } from "../http.js";
import { createNote, listNotes, searchNotes } from "./repo.js";

export const notesRouter = Router();

function readNoteBody(input: unknown): string | null {
  if (typeof input !== "object" || input === null || !("body" in input)) {
    return null;
  }
  if (typeof input.body !== "string") {
    return null;
  }
  const body = input.body.trim();
  return body.length > 0 ? body : null;
}

notesRouter.get(
  "/search",
  asyncHandler(async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (!q) {
      res.status(400).type("text").send("q required\n");
      return;
    }
    res.json(await searchNotes(q));
  }),
);

notesRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.json(await listNotes());
  }),
);

notesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = readNoteBody(req.body);
    if (!body) {
      res.status(400).type("text").send("body required\n");
      return;
    }
    res.status(201).json(await createNote(body));
  }),
);
