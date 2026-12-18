-- Dedicated `player_cards` table separating sandbox vs. production IRL Cards
-- per player when sharing a single Supabase database.
-- Safe to run multiple times (idempotent).

CREATE TABLE IF NOT EXISTS public.player_cards (
  id BIGSERIAL PRIMARY KEY,
  player_id INTEGER NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL,
  environment TEXT NOT NULL CHECK (environment IN ('sandbox', 'production')),
  chain_id TEXT NOT NULL,
  asset TEXT NOT NULL,
  onboarded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT player_cards_player_env_unique UNIQUE (player_id, environment)
);

COMMENT ON TABLE public.player_cards IS
  'Privy/Bridge virtual IRL Cards linked to players, scoped by environment (sandbox vs production)';

CREATE INDEX IF NOT EXISTS idx_player_cards_card_id
  ON public.player_cards (card_id);

CREATE INDEX IF NOT EXISTS idx_player_cards_environment
  ON public.player_cards (environment);

-- Clean up the earlier single-environment columns on `players` if they were added.
ALTER TABLE public.players
  DROP COLUMN IF EXISTS irl_card_id,
  DROP COLUMN IF EXISTS irl_card_onboarded_at;

DROP INDEX IF EXISTS public.idx_players_irl_card_id;
