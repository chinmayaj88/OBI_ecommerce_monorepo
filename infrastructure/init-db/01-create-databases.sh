#!/bin/bash
set -e

# Create databases for microservices
# This script runs automatically when PostgreSQL container starts for the first time

# Function to create database if it doesn't exist
create_database_if_not_exists() {
    local db_name=$1
    psql -v ON_ERROR_STOP=0 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -tc "SELECT 1 FROM pg_database WHERE datname = '$db_name'" | grep -q 1 || \
    psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "CREATE DATABASE $db_name"
}

# Create databases
create_database_if_not_exists "product_order_db"
create_database_if_not_exists "customer_db"
create_database_if_not_exists "auth_db"

# Grant privileges (idempotent - safe to run multiple times)
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    GRANT ALL PRIVILEGES ON DATABASE product_order_db TO $POSTGRES_USER;
    GRANT ALL PRIVILEGES ON DATABASE customer_db TO $POSTGRES_USER;
    GRANT ALL PRIVILEGES ON DATABASE auth_db TO $POSTGRES_USER;
EOSQL

