CREATE TABLE delivery_quotes (
  id TEXT PRIMARY KEY,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  meters INTEGER NOT NULL,
  cents INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE checkout_orders (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  details TEXT NOT NULL,
  items TEXT NOT NULL,
  shipping INTEGER NOT NULL,
  total INTEGER NOT NULL,
  provider_id TEXT UNIQUE,
  checkout_url TEXT,
  state TEXT NOT NULL DEFAULT 'pending',
  paid_on TEXT,
  created_at INTEGER NOT NULL
);
