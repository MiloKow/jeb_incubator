# Backend API - JEB Incubator

## 📋 Description

The JEB Incubator backend API is built with **FastAPI** and uses **PostgreSQL** as the database. It provides all the necessary endpoints to manage users, startups, investors, events, news, and the chat system.

## 🏗️ Architecture

### File Structure

```
backend/
├── main.py              # Main entry point with all endpoints
├── database.py          # SQLAlchemy database configuration
├── models.py            # SQLAlchemy models (database tables)
├── schemas.py           # Pydantic schemas for data validation
├── auth.py              # JWT authentication system
├── email_service.py     # Email sending service
├── analytics_service.py # Analytics service for view tracking
├── fetch_jeb.py         # JEB API synchronization script
├── diagnostic_put.py    # Diagnostic utilities
├── requirements.txt     # Python dependencies
├── Dockerfile          # Docker configuration
├── tests/              # Unit and integration tests
└── logs/               # Database backup logs
```

### Technologies Used

- **FastAPI**: Modern and performant web framework
- **SQLAlchemy**: ORM for database management
- **PostgreSQL**: Relational database
- **Pydantic**: Data validation and serialization
- **JWT**: Token-based authentication
- **BCrypt**: Secure password hashing
- **Uvicorn**: ASGI server

## 🚀 Installation and Setup

### Prerequisites

- Python 3.10+
- PostgreSQL 15+
- Docker (optional but recommended)

### Local Installation

1. **Clone the repository and navigate to the backend folder**
```bash
cd backend
```

2. **Create a virtual environment**
```bash
python -m venv .venv
source .venv/bin/activate  # On Linux/Mac
# or
.venv\Scripts\activate     # On Windows
```

3. **Install dependencies**
```bash
pip install -r requirements.txt
```

4. **Configure environment variables**
Create a `.env` file at the project root with:
```env
POSTGRES_USER=user
POSTGRES_PASSWORD=password
POSTGRES_DB=myapp
DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/myapp
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

5. **Start PostgreSQL database**
```bash
# With Docker
docker run --name jeb-postgres -e POSTGRES_USER=user -e POSTGRES_PASSWORD=password -e POSTGRES_DB=myapp -p 5432:5432 -d postgres:15

# Or use a local PostgreSQL installation
```

6. **Start the API**
```bash
uvicorn main:app --host 0.0.0.0 --port 9000 --reload
```

### Setup with Docker (recommended)

```bash
# From the project root
make run
# or
docker-compose up
```

The API will be available at `http://localhost:9000`

## 📚 API Documentation

### Access Documentation

- **Interactive Documentation (Swagger)**: `http://localhost:9000/docs`
- **ReDoc Documentation**: `http://localhost:9000/redoc`

### Main Endpoints

#### Authentication
- `POST /register` - Create a new account
- `POST /login` - Login (returns JWT token)
- `POST /forgot-password` - Request password reset
- `POST /reset-password-confirm` - Confirm password reset
- `GET /me` - Get current user information
- `PUT /me` - Update profile

#### Users
- `GET /users` - List users
- `GET /users/{user_id}` - User details
- `GET /users/search?email=...` - Search user by email
- `POST /users` - Create user
- `PUT /users/{user_id}` - Update user
- `DELETE /users/{user_id}` - Delete user

#### Startups
- `GET /startups` - List startups
- `GET /startups/{startup_id}` - Startup details
- `POST /startups` - Create startup
- `PUT /startups/{startup_id}` - Update startup
- `DELETE /startups/{startup_id}` - Delete startup
- `POST /startups/{startup_id}/invest` - Invest in startup
- `GET /startups/{startup_id}/investors` - List investors

#### Events
- `GET /events` - List events
- `GET /events/{event_id}` - Event details
- `POST /events` - Create event
- `PUT /events/{event_id}` - Update event
- `POST /events/{event_id}/register` - Register for event
- `GET /events/{event_id}/registrations` - List registrations

#### Chat and Conversations
- `GET /conversations` - User conversations
- `GET /conversations/{conversation_id}` - Conversation details
- `POST /conversations` - Create conversation
- `POST /conversations/{conversation_id}/messages` - Send message
- `PUT /conversations/{conversation_id}/read-all` - Mark all messages as read

#### Opportunities
- `GET /opportunities` - List opportunities
- `GET /opportunities/{opportunity_id}` - Opportunity details
- `POST /opportunities` - Create opportunity
- `GET /opportunities/featured` - Featured opportunities

#### Analytics
- `POST /analytics/events/{event_id}/view` - Track event view
- `POST /startups/{startup_id}/increment-view` - Increment startup views
- `GET /stats` - Global database statistics

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication:

1. **Login**: `POST /login` with email/password returns a token
2. **Usage**: Include token in `Authorization: Bearer <token>` header
3. **Expiration**: Tokens expire after 30 minutes by default

### Usage Example

```bash
# Login
curl -X POST "http://localhost:9000/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=user@example.com&password=password"

# Use the returned token
curl -X GET "http://localhost:9000/me" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIs..."
```

## 🗄️ Data Models

### Main Models

- **User**: System users (founders, investors, admins)
- **Startup**: Companies/projects
- **Investor**: Investors
- **Founder**: Founders linked to startups
- **Event**: Events
- **News**: News articles
- **Opportunity**: Funding/partnership opportunities
- **Conversation**: Conversations between startups and investors
- **ChatMessage**: Messages in conversations

### Main Relationships

- A user can be linked to a founder or investor
- Founders are linked to startups
- Conversations connect startups and investors
- Events can have registrations

## 🧪 Tests

### Run Tests

```bash
# Quick tests
cd tests
./quick_test.sh

# Complete tests
python test_endpoints.py

# Opportunities specific tests
python test_opportunities.py
```

### Test Structure

- `test_endpoints.py`: Main endpoint tests
- `test_opportunities.py`: Opportunities specific tests
- `test_chat_endpoints.py`: Chat system tests
- `quick_test.sh`: Quick tests via curl

## 📊 Database

### Migration and Initialization

The database is automatically initialized at startup with:
- `db_jeb_postgresql.sql`: Structure and initial data
- `init-db.sh`: Initialization script

### Backup

Automatic backups are created in the `logs/` folder with format:
`db_backup_YYYYMMDD_HHMMSS.json`

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection URL | - |
| `SECRET_KEY` | Secret key for JWT | - |
| `ALGORITHM` | JWT encryption algorithm | HS256 |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime | 30 |
| `UVICORN_HOST` | Server host | 127.0.0.1 |
| `UVICORN_PORT` | Server port | 9000 |

### CORS

The API accepts requests from:
- `http://localhost:4000` (Next.js frontend)
- `http://localhost:3000` (development)
- `http://127.0.0.1:4000`
- `http://127.0.0.1:3000`

## 🐛 Troubleshooting

### Common Issues

1. **Database connection error**
   - Check that PostgreSQL is running
   - Verify environment variables
   - Check that port 5432 is not occupied

2. **"Table does not exist" error**
   - Restart database initialization
   - Verify that `db_jeb_postgresql.sql` is executed

3. **JWT authentication error**
   - Verify that `SECRET_KEY` is defined
   - Check that token is not expired

### Logs

Application logs are visible with:
```bash
# With Docker
docker logs g-svr-500-lyn-5-1-survivor-2-backend-1

# Locally
# Logs are displayed directly in the terminal
```

## 🔄 Related Services

### JEB Synchronization

The `fetch_jeb.py` service synchronizes data with the external JEB API:
- Automatically launched with Docker Compose
- Saves data in `logs/`
- Can be run manually: `python fetch_jeb.py`

### Analytics

The `analytics_service.py` service handles tracking:
- View counters for startups, events, news
- Engagement statistics
- Dashboard metrics

## 📈 Performance

### Optimizations

- Use of indexes on frequently searched columns
- Pagination on all list endpoints
- Caching of frequent queries
- Lazy loading of SQLAlchemy relationships

### Monitoring

- `/stats` endpoint for global metrics
- Request logs with response times
- Database healthcheck

## 🤝 Contribution

### Code Standards

- **Formatting**: Use `ruff format`
- **Linting**: Pass `ruff check` and `mypy`
- **Tests**: Add tests for new features

### Useful Commands

```bash
# Format code
python -m ruff format .

# Lint
python -m ruff check .

# Type checking
python -m mypy .

# With Make (from root)
make format
make lint
make lint-fix
```
