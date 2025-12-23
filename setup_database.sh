#!/bin/bash

# JEB Incubator Database Setup Script
# This script sets up the PostgreSQL database with all necessary tables and constraints

echo "🚀 Starting JEB Incubator Database Setup..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Check if docker-compose is available
if ! command -v docker-compose > /dev/null 2>&1; then
    echo "❌ docker-compose is not installed. Please install it first."
    exit 1
fi

# Start the database container
echo "📦 Starting PostgreSQL database container..."
docker-compose up -d db

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
sleep 10

# Check if database is responsive
max_attempts=30
attempt=1
while [ $attempt -le $max_attempts ]; do
    if PGPASSWORD=password psql -h localhost -p 5431 -U user -d myapp -c "SELECT 1;" > /dev/null 2>&1; then
        echo "✅ Database is ready!"
        break
    else
        if [ $attempt -eq $max_attempts ]; then
            echo "❌ Database failed to start after $max_attempts attempts."
            exit 1
        fi
        echo "🔄 Attempt $attempt/$max_attempts: Database not ready yet, waiting..."
        sleep 2
        ((attempt++))
    fi
done

# Apply the database schema
echo "🔧 Applying PostgreSQL database schema..."
if PGPASSWORD=password psql -h localhost -p 5431 -U user -d myapp -f db_jeb_postgresql.sql; then
    echo "✅ Database schema applied successfully!"
else
    echo "❌ Failed to apply database schema."
    exit 1
fi

# Verify tables were created
echo "🔍 Verifying database setup..."
table_count=$(PGPASSWORD=password psql -h localhost -p 5431 -U user -d myapp -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';")

if [ "$table_count" -ge 16 ]; then
    echo "✅ Database setup completed successfully! ($table_count tables created)"
    echo "🔍 Verifying opportunities table schema..."
    python3 backend/verify_opportunity_setup.py
    echo ""
    echo "📋 Database connection details:"
    echo "   Host: localhost"
    echo "   Port: 5431"
    echo "   Database: myapp"
    echo "   User: user"
    echo "   Password: password"
    echo ""
    echo "🎉 You can now run the API synchronization:"
    echo "   python backend/fetch_jeb.py"
else
    echo "❌ Database setup verification failed. Expected at least 16 tables, found $table_count."
    exit 1
fi
