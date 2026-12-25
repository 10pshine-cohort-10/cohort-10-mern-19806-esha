-- A version number that goes up on every change, so two tabs cannot silently overwrite each other.
ALTER TABLE notes ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;
