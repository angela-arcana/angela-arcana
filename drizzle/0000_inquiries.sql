CREATE TABLE IF NOT EXISTS preview_inquiries (
  id TEXT PRIMARY KEY NOT NULL,
  created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  interest TEXT NOT NULL,
  message TEXT NOT NULL,
  delivery TEXT NOT NULL DEFAULT 'preview' CHECK (delivery='preview')
);
