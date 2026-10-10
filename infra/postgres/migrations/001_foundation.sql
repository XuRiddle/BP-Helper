CREATE TABLE regions (
    id text PRIMARY KEY CHECK (id IN ('cn', 'global')),
    display_name text NOT NULL
);
INSERT INTO regions (id, display_name) VALUES ('cn', '国服'), ('global', '国际服');

-- Empty by design: game rules or strengths are published only after source review.
CREATE TABLE knowledge_releases (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    region_id text NOT NULL REFERENCES regions(id),
    patch_id text NOT NULL CHECK (length(trim(patch_id)) > 0),
    season_id text NOT NULL CHECK (length(trim(season_id)) > 0),
    ruleset_id text NOT NULL CHECK (length(trim(ruleset_id)) > 0),
    knowledge_version text NOT NULL CHECK (length(trim(knowledge_version)) > 0),
    payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
    sources jsonb NOT NULL CHECK (jsonb_typeof(sources) = 'array' AND jsonb_array_length(sources) > 0),
    reviewed_by text NOT NULL CHECK (length(trim(reviewed_by)) > 0),
    reviewed_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (region_id, patch_id, season_id, ruleset_id, knowledge_version)
);

-- The API currently needs read access only. Future write features get explicit migrations.
GRANT SELECT ON regions, knowledge_releases TO bph_app;
