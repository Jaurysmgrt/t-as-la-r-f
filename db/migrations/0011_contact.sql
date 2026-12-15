-- Messages envoyés via le formulaire de contact (point de contact LCEN / DSA, exercice des droits RGPD)
CREATE TABLE contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL CHECK (topic IN ('question','donnees','signalement','autorite','publicite','autre')),
  email text NOT NULL,
  message text NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  ip_hash text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','done')),
  created_at timestamptz NOT NULL DEFAULT now(),
  handled_at timestamptz
);
CREATE INDEX contact_messages_open_idx ON contact_messages (status, created_at);
