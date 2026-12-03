CREATE TABLE note_outbox (
	id BIGSERIAL PRIMARY KEY,
	note_id BIGINT NOT NULL,
	title TEXT NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now())