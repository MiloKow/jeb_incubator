.PHONY: help setup run down clean build lint lint-fix

# Default target
help:
	@echo "Available targets:"
	@echo "  setup       - Build Docker images and install dependencies"
	@echo "  run         - Start all services with docker-compose"
	@echo "  down        - Stop all services with docker-compose"
	@echo "  clean       - Stop services and remove containers/volumes"
	@echo "  build       - Build all applications"
	@echo "  lint        - Run linting for all applications"
	@echo "  lint-fix    - Fix Python linting issues automatically"

# Build Docker images and setup development environment
setup:
	@echo "🔧 Setting up development environment..."
	docker-compose build
	docker-compose up -d
	docker-compose down
	@echo "✅ Setup complete!"

# Start all services
run:
	@echo "🚀 Starting development environment..."
	docker-compose up --build
	@echo "🎉 Services are running!"
	@echo "  • Frontend: http://localhost:4000"
	@echo "  • API: http://localhost:9000"

# Stop all services
down:
	@echo "🛑 Stopping all services..."
	docker-compose down
	@echo "✅ Services stopped!"

# Clean up containers and volumes
clean:
	@echo "🧹 Cleaning up development environment..."
	docker-compose down -v --remove-orphans
	docker system prune -f
	@echo "✅ Cleanup complete!"

# Build all applications using Turborepo
build:
	@echo "🔨 Building all applications..."
	npm run build
	@echo "✅ Build complete!"

# Run linting for all applications
lint:
	@echo "🔍 Running linting..."
	@echo "📝 Linting Python code..."
	docker-compose exec backend python -m ruff check . --no-cache
	docker-compose exec backend python -m mypy .
	@echo "🔍 Linting JavaScript/TypeScript code..."
	docker-compose exec frontend npm run lint
	@echo "✅ Linting complete!"

# Format Python code with Ruff
format:
	@echo "🎨 Formatting Python code..."
	docker-compose exec backend python -m ruff format .
	@echo "✅ Formatting complete!"

# Fix Python linting issues automatically
lint-fix:
	@echo "🔧 Fixing Python linting issues..."
	docker-compose exec backend python -m ruff check --fix .
	@echo "✅ Linting fixes complete!"
