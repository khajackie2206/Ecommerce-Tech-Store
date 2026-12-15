#!/bin/bash
# Runs a .sql file from this folder against the app database.
# Executed INSIDE the PostgreSQL container (see the db:* scripts in the root package.json),
# where POSTGRES_USER and POSTGRES_DB are already set by docker-compose.
#
# Usage: bash /database/run-sql.sh seed.sql
set -euo pipefail

FILE="/database/${1:?Usage: run-sql.sh <file.sql>}"

# ON_ERROR_STOP=1: stop and return an error code when a statement fails
# Files are UTF-8, PostgreSQL's own encoding, so Vietnamese text is stored correctly
psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f "$FILE"
