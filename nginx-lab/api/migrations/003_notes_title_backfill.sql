UPDATE notes
SET title = body
WHERE title IS NULL
	AND id IN (
		SELECT id FROM notes
		WHERE title IS NULL
		ORDER BY id
		-- LIMIT 1000
	)