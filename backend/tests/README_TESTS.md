# 🧪 Tests for JEB Incubator API

This folder contains a complete test suite for the JEB Incubator API, including chat system tests.

## 📋 Test Structure

### Base Tests
- `test_endpoints.py` - Basic CRUD endpoint tests
- `test_regression.py` - Regression tests to ensure new features don't break existing ones
- `quick_test.sh` - Quick test script

### Chat System Tests
- `test_chat_system.py` - Complete chat system tests with pytest
- `test_chat_performance.py` - Performance tests for the chat system
- `test_chat_load.py` - Load tests with many simultaneous users
- `test_chat_endpoints.py` - Simple chat endpoint tests

### Configuration and Utilities
- `test_config.py` - Centralized configuration for all tests
- `run_all_tests.py` - Main script to run all tests
- `README_TESTS.md` - This file

## 🚀 How to Run Tests

### Quick test
```bash
./quick_test.sh
```

### Complete test of all endpoints
```bash
python test_endpoints.py
```

### Regression tests
```bash
python test_regression.py
```

### Chat system tests
```bash
# Unit tests with pytest
python test_chat_system.py

# Performance tests
python test_chat_performance.py

# Load tests
python test_chat_load.py
```

### All tests
```bash
python run_all_tests.py
```

## 📊 Test Types

### 1. Regression Tests
- Verify that new features haven't broken existing ones
- Test all CRUD endpoints
- Include authentication and error handling tests

### 2. Chat System Tests
- Unit tests with pytest
- Integration tests
- Performance tests
- Load tests

### 3. Performance Tests
- Measure response times
- Test concurrency
- Simulate heavy loads

### 4. Load Tests
- Simulate many simultaneous users
- Test system robustness
- Measure performance under load

## ⚙️ Configuration

### Environment Variables

You can configure tests via environment variables:

```bash
# Base API URL
export TEST_BASE_URL="http://localhost:9000"

# Timeouts
export TEST_REQUEST_TIMEOUT="10"
export TEST_TIMEOUT="300"

# Performance tests
export PERF_NUM_CONVERSATIONS="100"
export PERF_NUM_MESSAGES="1000"
export PERF_MAX_WORKERS="20"

# Load tests
export LOAD_NUM_USERS="100"
export LOAD_NUM_CONVERSATIONS="50"
export LOAD_TEST_DURATION="300"
export LOAD_MAX_WORKERS="50"

# Regression tests
export REGRESSION_CLEANUP="true"
export REGRESSION_DATA_PREFIX="regression-test"
```

### Default Configuration

Default configuration is defined in `test_config.py` and can be modified according to your needs.

## 📋 Prerequisites

- API server must be running on port 9000
- Python 3.7+
- Required Python libraries:
  - requests
  - pytest (for unit tests)
  - statistics (included in Python 3.4+)

## 🔧 Installing Dependencies

```bash
pip install requests pytest
```

## 📊 Tested Endpoints

| Entity | GET | GET/:id | POST | PUT | DELETE | Chat |
|--------|-----|---------|------|-----|--------|------|
| Users | ✅ | ✅ | ✅ | ✅ | ✅ | - |
| Startups | ✅ | ✅ | ✅ | ✅ | ✅ | - |
| Investors | ✅ | ✅ | ✅ | ✅ | ✅ | - |
| News | ✅ | ✅ | ✅ | ✅ | ✅ | - |
| Events | ✅ | ✅ | ✅ | ✅ | ✅ | - |
| Stats | ✅ | - | - | - | - | - |
| Conversations | ✅ | ✅ | ✅ | - | - | ✅ |
| Messages | ✅ | - | ✅ | ✅ | - | ✅ |

## 💬 Chat System Tests

### Tested Chat Endpoints
- `GET /conversations` - List conversations
- `POST /conversations` - Create conversation
- `GET /conversations/{id}` - Retrieve conversation with messages
- `POST /conversations/{id}/messages` - Send message
- `PUT /conversations/{id}/messages/{msg_id}/read` - Mark message as read
- `PUT /conversations/{id}/read-all` - Mark all messages as read

### Tested Features
- ✅ Creating conversations between startups and investors
- ✅ Sending and receiving messages
- ✅ Managing read status
- ✅ Access control and security
- ✅ Performance under load
- ✅ Error handling

## 🎯 Manual Request Examples

### Create a conversation
```bash
curl -X POST "http://localhost:9000/conversations" \
-H "Content-Type: application/json" \
-H "Authorization: Bearer YOUR_TOKEN" \
-d '{
  "startup_id": 1,
  "investor_id": 1,
  "subject": "Funding discussion"
}'
```

### Send a message
```bash
curl -X POST "http://localhost:9000/conversations/1/messages" \
-H "Content-Type: application/json" \
-H "Authorization: Bearer YOUR_TOKEN" \
-d '{
  "conversation_id": 1,
  "content": "Hello, we are interested in your project.",
  "message_type": "text"
}'
```

### Retrieve a conversation
```bash
curl -X GET "http://localhost:9000/conversations/1" \
-H "Authorization: Bearer YOUR_TOKEN"
```

## 🛡️ Allowed User Roles

- `admin` - Administrator
- `startup` - Startup representative
- `investor` - Investor
- `partner` - Partner
- `visitor` - Visitor (default)
- `founder` - Founder

## ⚠️ Important Notes

### Test Data
- Tests create temporary test data
- Data is automatically cleaned up after tests
- Each test uses unique data to avoid conflicts

### Authentication
- Chat tests require authentication
- Test users are created automatically
- Authentication tokens are managed automatically

### Performance
- Performance tests can take time
- Load tests simulate heavy load
- Monitor resource usage during tests

## 🔧 Troubleshooting

### API server not accessible
```bash
# Check if API is running
curl http://localhost:9000/

# Check Docker containers
docker-compose ps

# View logs
docker logs g-svr-500-lyn-5-1-survivor-2-backend-1
```

### Failing tests
- Check detailed logs
- Verify database is accessible
- Check that chat tables exist

### Performance issues
- Reduce number of users in tests
- Increase timeouts
- Check system resources

### Common errors
- **API not accessible**: Check that backend server is running
- **Timeout**: Increase timeouts in configuration
- **Insufficient memory**: Reduce number of users in load tests

## 📈 Usage Examples

### Quick endpoint test
```bash
python test_endpoints.py
```

### Complete test with all test types
```bash
python run_all_tests.py
```

### Performance test only
```bash
python test_chat_performance.py
```

### Load test with custom configuration
```bash
export LOAD_NUM_USERS="50"
export LOAD_TEST_DURATION="120"
python test_chat_load.py
```

## 🤝 Contribution

To add new tests:
1. Create a new test file
2. Follow naming convention `test_*.py`
3. Use centralized configuration in `test_config.py`
4. Add test to `run_all_tests.py`
5. Document the test in this README