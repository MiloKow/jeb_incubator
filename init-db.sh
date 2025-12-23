#!/bin/bash
set -e

# Script d'initialisation de la base de données
# Ce script est exécuté automatiquement par le container PostgreSQL

echo "🚀 Initialisation de la base de données JEB Incubator..."

# Exécuter le script SQL d'initialisation
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Log de début d'initialisation
    SELECT 'Création du schéma JEB Incubator...' as status;
EOSQL

# Exécuter le fichier SQL principal
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f /docker-entrypoint-initdb.d/01-init.sql

echo "✅ Base de données JEB Incubator initialisée avec succès!"
