-- Single source of truth for events featured on the homepage IRL Picks section.
-- Each row points at exactly one DICE event or one manual (CMS) event.
-- The cap of 3 matches MAX_HOMEPAGE_FEATURED_EVENTS in lib/home/homepage-featured.ts.
--
-- featured_dice_events and manual_events.is_featured are left in place for rollback;
-- drop them in a follow-up migration once this has shipped.

CREATE TABLE IF NOT EXISTS homepage_featured_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dice_event_id TEXT UNIQUE,
  manual_event_id UUID UNIQUE REFERENCES manual_events (id) ON DELETE CASCADE,
  featured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT homepage_featured_events_one_source CHECK (
    (dice_event_id IS NOT NULL)::int + (manual_event_id IS NOT NULL)::int = 1
  )
);

COMMENT ON TABLE homepage_featured_events IS
  'Events featured on the homepage IRL Picks section (DICE or manual). At most 3 rows, enforced by trigger.';
COMMENT ON COLUMN homepage_featured_events.dice_event_id IS
  'Base64-encoded DICE event id (e.g. RXZlbnQ6NjA0ODM=). Set when the featured event comes from DICE.';
COMMENT ON COLUMN homepage_featured_events.manual_event_id IS
  'manual_events.id. Set when the featured event was entered in the CMS.';

ALTER TABLE homepage_featured_events ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION enforce_homepage_featured_events_cap()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Serialize concurrent inserts so two admins cannot both pass the count check.
  PERFORM pg_advisory_xact_lock(hashtext('homepage_featured_events_cap'));

  IF (SELECT COUNT(*) FROM homepage_featured_events) >= 3 THEN
    RAISE EXCEPTION 'homepage_featured_cap_reached'
      USING ERRCODE = 'P0001',
            HINT = 'Unfeature an event before featuring another.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS homepage_featured_events_cap ON homepage_featured_events;
CREATE TRIGGER homepage_featured_events_cap
BEFORE INSERT ON homepage_featured_events
FOR EACH ROW
EXECUTE FUNCTION enforce_homepage_featured_events_cap();

-- Backfill from the old storage, oldest featured first, never exceeding the cap.
INSERT INTO homepage_featured_events (dice_event_id, manual_event_id, featured_at)
SELECT source.dice_event_id, source.manual_event_id, source.featured_at
FROM (
  SELECT dice_event_id, NULL::uuid AS manual_event_id, featured_at
  FROM featured_dice_events
  UNION ALL
  SELECT NULL::text, id, COALESCE(updated_at, created_at, NOW())
  FROM manual_events
  WHERE is_featured = true
) AS source
WHERE NOT EXISTS (
  SELECT 1
  FROM homepage_featured_events existing
  WHERE existing.dice_event_id = source.dice_event_id
     OR existing.manual_event_id = source.manual_event_id
)
ORDER BY source.featured_at ASC
LIMIT GREATEST(0, 3 - (SELECT COUNT(*) FROM homepage_featured_events));
