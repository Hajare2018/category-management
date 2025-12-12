# Multi-Level Category Management API

A production-ready NestJS API for managing hierarchical (nested) categories with JWT authentication, MongoDB integration, and comprehensive test coverage.

## Features

✅ **User Authentication**
- JWT-based authentication
- User registration & login
- Password hashing with bcryptjs

✅ **Category Management**
- Create nested categories with optional parent
- Fetch categories in tree structure
- Update category name and status
- Delete categories with automatic child reassignment
- Circular reference prevention
- Cascade status updates to children

✅ **Performance Optimizations**
- Indexed MongoDB queries
- Efficient tree building algorithms
- Lean queries for read-heavy operations
- Bulk updates for status changes

✅ **Testing**
- Unit tests with Jest
- Service & controller tests
- Mock database interactions
- Input validation tests
- Error handling tests

## Tech Stack

- **Runtime**: Node.js
- **Framework**: NestJS
- **Language**: TypeScript
- **Database**: MongoDB with Mongoose ORM
- **Authentication**: JWT with Passport
- **Testing**: Jest & Supertest
- **Containerization**: Docker & Docker Compose

## Project Structure

```
src/
├── auth/
│   ├── dto/
│   │   ├── login.dto.ts
│   │   └── register.dto.ts
│   ├── auth.controller.ts
│   ├── auth.module.ts
│   ├── auth.service.ts
│   ├── auth.service.spec.ts
│   └── jwt.strategy.ts
├── category/
│   ├── dto/
│   │   ├── create-category.dto.ts
│   │   └── update-category.dto.ts
│   ├── category.controller.ts
│   ├── category.module.ts
│   ├── category.service.ts
│   └── category.service.spec.ts
├── schemas/
│   ├── category.schema.ts
│   └── user.schema.ts
├── config/
│   └── database.config.ts
├── app.module.ts
└── main.ts
```

## Installation & Setup

### Prerequisites
- Node.js 18+ 
- MongoDB (local or remote)
- npm or yarn

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

Create a `.env` file in the root directory:

```env
MONGODB_URI=mongodb://localhost:27017/category-management
JWT_SECRET=your-secret-key-change-this-in-production
JWT_EXPIRATION=24h
PORT=3000
NODE_ENV=development
```

### 3. Start MongoDB

**Option A: Local MongoDB**
```bash
mongod
```

**Option B: Docker MongoDB**
```bash
docker run -d -p 27017:27017 --name mongodb mongo:6.0
```

**Option C: Docker Compose**
```bash
docker-compose up -d
```

### 4. Run the Application

**Development Mode**
```bash
npm run start:dev
```

**Production Build**
```bash
npm run build
npm run start:prod
```

**Docker**
```bash
docker-compose up
```

The API will be available at `http://localhost:3000`

## Testing

### Run All Tests
```bash
npm test
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

### Generate Coverage Report
```bash
npm run test:cov
```

## API Endpoints

### Authentication

#### Register
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### Categories

All category endpoints require JWT authentication. Include the token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

#### Create Category
```http
POST /api/category
Content-Type: application/json
Authorization: Bearer <token>

{
  "name": "Electronics",
  "parent": null
}
```

**Response:**
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "name": "Electronics",
  "parent": null,
  "status": "active",
  "createdBy": "507f1f77bcf86cd799439010",
  "createdAt": "2024-12-11T10:30:00.000Z",
  "updatedAt": "2024-12-11T10:30:00.000Z"
}
```

#### Get All Categories (Tree Format)
```http
GET /api/category
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Electronics",
    "status": "active",
    "children": [
      {
        "_id": "507f1f77bcf86cd799439012",
        "name": "Mobile Phones",
        "status": "active",
        "children": [
          {
            "_id": "507f1f77bcf86cd799439013",
            "name": "Smartphones",
            "status": "active",
            "children": []
          }
        ]
      }
    ]
  }
]
```

#### Get Single Category
```http
GET /api/category/507f1f77bcf86cd799439011
Authorization: Bearer <token>
```

#### Update Category
```http
PUT /api/category/507f1f77bcf86cd799439011
Content-Type: application/json
Authorization: Bearer <token>

{
  "name": "Electronics & Gadgets",
  "status": "inactive"
}
```

**Response:**
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "name": "Electronics & Gadgets",
  "status": "inactive",
  "parent": null,
  "createdBy": "507f1f77bcf86cd799439010",
  "createdAt": "2024-12-11T10:30:00.000Z",
  "updatedAt": "2024-12-11T10:35:00.000Z"
}
```

**Note:** When marking a category as inactive, all child categories are automatically marked as inactive.

#### Delete Category
```http
DELETE /api/category/507f1f77bcf86cd799439011
Authorization: Bearer <token>
```

**Response:**
```json
{
  "message": "Category deleted successfully"
}
```

**Note:** When a category is deleted, all its child categories are reassigned to the parent category.

## Key Features Explained

### 1. Tree Structure
Categories are stored in a flat structure in MongoDB but returned as a nested tree for easy visualization:
- Root categories have `parent: null`
- Child categories have `parent: <parentCategoryId>`
- API automatically builds the tree structure

### 2. Cascade Status Updates
When a category is marked as inactive:
- All direct children are marked inactive
- All descendants are recursively marked inactive
- Ensures data consistency

### 3. Delete with Reassignment
When a category is deleted:
- All direct children are reassigned to its parent
- If deleted category is root, children become root
- Prevents data loss

### 4. Circular Reference Prevention
The system prevents creating circular references:
- Cannot set a category as its own parent
- Cannot create a parent chain that loops back

### 5. Performance Optimizations
- **Indexes**: Composite indexes on (parent, status), (createdBy), and (name, parent, createdBy)
- **Lean Queries**: Read operations use `.lean()` to exclude Mongoose overhead
- **Efficient Tree Building**: Single pass algorithm to build tree structure
- **Bulk Updates**: Cascade updates use single bulk operations

## Error Handling

The API returns appropriate HTTP status codes:

| Status | Meaning |
|--------|---------|
| 201 | Resource created successfully |
| 200 | Request successful |
| 400 | Bad request (validation error) |
| 401 | Unauthorized (missing/invalid token) |
| 404 | Resource not found |
| 409 | Conflict (duplicate email, circular reference) |
| 500 | Internal server error |

Example error response:
```json
{
  "statusCode": 400,
  "message": "This would create a circular reference",
  "error": "Bad Request"
}
```

## Testing with Postman

### Import Collection

Create a Postman collection with the following requests:

```json
{
  "info": {
    "name": "Category Management API",
    "version": "1.0.0"
  },
  "item": [
    {
      "name": "Auth",
      "item": [
        {
          "name": "Register",
          "request": {
            "method": "POST",
            "url": "http://localhost:3000/api/auth/register",
            "body": {
              "mode": "raw",
              "raw": "{\"email\": \"user@example.com\", \"password\": \"password123\"}"
            }
          }
        },
        {
          "name": "Login",
          "request": {
            "method": "POST",
            "url": "http://localhost:3000/api/auth/login",
            "body": {
              "mode": "raw",
              "raw": "{\"email\": \"user@example.com\", \"password\": \"password123\"}"
            }
          }
        }
      ]
    },
    {
      "name": "Categories",
      "item": [
        {
          "name": "Create Category",
          "request": {
            "method": "POST",
            "url": "http://localhost:3000/api/category",
            "header": {
              "Authorization": "Bearer <token>"
            },
            "body": {
              "mode": "raw",
              "raw": "{\"name\": \"Electronics\"}"
            }
          }
        },
        {
          "name": "Get All Categories",
          "request": {
            "method": "GET",
            "url": "http://localhost:3000/api/category",
            "header": {
              "Authorization": "Bearer <token>"
            }
          }
        }
      ]
    }
  ]
}
```

## Deployment

### Docker Deployment

```bash
# Build Docker image
docker build -t category-management-api .

# Run container
docker run -p 3000:3000 -e MONGODB_URI=mongodb://your-mongodb:27017/category-management category-management-api
```

### Docker Compose

```bash
docker-compose up -d
```

### Deploy to Render

1. Push code to GitHub
2. Create new Web Service on Render
3. Connect GitHub repository
4. Set environment variables:
   - `MONGODB_URI`: Your MongoDB Atlas connection string
   - `JWT_SECRET`: Your secret key
5. Deploy

### Deploy to Netlify Functions (Serverless)

Note: NestJS is not ideal for Netlify Functions. Consider Render or Heroku for full Node.js support.

## Performance Metrics

With proper indexing, expected performance:
- **Create category**: < 50ms
- **Get all categories (tree)**: < 100ms (for 1000 categories)
- **Update category**: < 50ms
- **Delete category**: < 100ms
- **Cascade updates**: < 200ms (for deep hierarchies)

## Code Quality

```bash
# Run linting
npm run lint

# Format code
npm run format

# Check test coverage
npm run test:cov
```

Expected test coverage:
- Statements: > 85%
- Branches: > 80%
- Functions: > 85%
- Lines: > 85%

## Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution**: Ensure MongoDB is running. Start with `mongod` or Docker.

### Invalid JWT Token
```
Error: Unauthorized
```
**Solution**: 
1. Verify token is included in Authorization header
2. Check token hasn't expired (24h)
3. Verify JWT_SECRET matches in .env

### Circular Reference Error
```
Error: This would create a circular reference
```
**Solution**: Cannot set a descendant as parent. Choose a different parent category.

## Contributing

Feel free to submit issues and enhancement requests!

## License

MIT

---

**Created for Senior MERN Stack Interview Task**
Built with ❤️ using NestJS & MongoDB