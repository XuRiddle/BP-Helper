\set app_password `cat /run/secrets/db_app_password`
CREATE ROLE bph_app LOGIN PASSWORD :'app_password';
GRANT CONNECT ON DATABASE bp_helper TO bph_app;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO bph_app;
