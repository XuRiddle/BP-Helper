\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE
    test_patch text := 'verify-' || txid_current()::text;
    application_role record;
BEGIN
    IF (SELECT count(*) FROM regions WHERE id IN ('cn', 'global')) <> 2 THEN
        RAISE EXCEPTION 'Both regions must be registered';
    END IF;
    SELECT rolsuper, rolcreatedb, rolcreaterole INTO application_role FROM pg_roles WHERE rolname = 'bph_app';
    IF application_role.rolsuper OR application_role.rolcreatedb OR application_role.rolcreaterole THEN
        RAISE EXCEPTION 'Application role must not have administrative privileges';
    END IF;
    IF NOT has_table_privilege('bph_app', 'knowledge_releases', 'SELECT') OR has_table_privilege('bph_app', 'knowledge_releases', 'INSERT') THEN
        RAISE EXCEPTION 'Application must have only the intended read privilege';
    END IF;
    IF has_table_privilege('bph_app', 'schema_migrations', 'INSERT') THEN
        RAISE EXCEPTION 'Application must not write migration metadata';
    END IF;

    INSERT INTO knowledge_releases (region_id, patch_id, season_id, ruleset_id, knowledge_version, payload, sources, reviewed_by, reviewed_at)
    VALUES ('cn', test_patch, 'test-season', 'test-rules', 'test-version', '{}', '["test-only"]', 'verification', now()),
           ('global', test_patch, 'test-season', 'test-rules', 'test-version', '{}', '["test-only"]', 'verification', now());
    BEGIN
        INSERT INTO knowledge_releases (region_id, patch_id, season_id, ruleset_id, knowledge_version, payload, sources, reviewed_by, reviewed_at)
        VALUES ('cn', test_patch, 'test-season', 'test-rules', 'test-version', '{}', '["test-only"]', 'verification', now());
        RAISE EXCEPTION 'Duplicate same-region release was accepted';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO knowledge_releases (region_id, patch_id, season_id, ruleset_id, knowledge_version, payload, sources, reviewed_by, reviewed_at)
        VALUES ('unknown', test_patch, 'test-season', 'test-rules', 'test-version', '{}', '["test-only"]', 'verification', now());
        RAISE EXCEPTION 'Unknown region was accepted';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    BEGIN
        INSERT INTO knowledge_releases (region_id, patch_id, season_id, ruleset_id, knowledge_version, payload, sources, reviewed_by, reviewed_at)
        VALUES ('cn', test_patch, 'test-season', 'test-rules', 'empty-sources', '{}', '[]', 'verification', now());
        RAISE EXCEPTION 'Knowledge without a source was accepted';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
END $$;
ROLLBACK;
SELECT 'Database constraints and role privileges verified; test writes rolled back' AS result;
