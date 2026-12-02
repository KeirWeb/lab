ALTER TABLE note_search
	ADD COLUMN tsv tsvector
	GENERATED ALWAYS AS (to_tsvector('simple', title)) STORED;

CREATE INDEX note_search_tsv_idx ON note_search USING GIN (tsv);
