import express from "express";
import type { ErrorRequestHandler } from "express";
import { notesRouter } from "./notes/routes.js";
import { startOutboxWorker } from "./notes/outbox.js";

const port = Number(process.env.PORT ?? 3000);
const app = express();

app.use(express.json({ limit: "32kb" }));

app.use((req, res, next) => {
  const started = Date.now();
  res.on("finish", () => {
    console.log(
      `${req.method} ${req.path} ${res.statusCode} ${Date.now() - started}ms`,
    );
  });
  next();
});

app.get("/health", (_req, res) => {
  res.type("text").send("ok\n");
});

app.use("/notes", notesRouter);

app.use((_req, res) => {
  res.status(404).type("text").send("not found\n");
});

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(500).type("text").send("db error\n");
};

app.use(errorHandler);

app.listen(port, "0.0.0.0", () => {
  console.log(`backend on http://127.0.0.1:${port}`);
  startOutboxWorker();
});
