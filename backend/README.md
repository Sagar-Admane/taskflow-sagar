# TaskFlow Backend

A REST API for the TaskFlow task management system built with Bun, TypeScript, Express, and PostgreSQL.

## Tech Stack

- **Runtime**: Bun
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT with bcrypt password hashing

## Features

- User registration and authentication
- Project management (CRUD operations)
- Task management with status, priority, and assignment
- JWT-based authentication
- PostgreSQL with Prisma ORM
- Docker containerization
- Database migrations and seeding
- **Bonus**: Pagination on list endpoints
- **Bonus**: Project statistics endpoint
- **Bonus**: Integration tests

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Git

### Running with Docker (Recommended)

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd taskflow/backend
   ```

2. Copy environment file:
   ```bash
   cp .env.example .env
   ```

3. Start the services:
   ```bash
   docker compose up
   ```

The API will be available at `http://localhost:3000`

### Local Development

1. Install dependencies:
   ```bash
   bun install
   ```

2. Set up PostgreSQL (via Docker):
   ```bash
   docker run --name postgres -e POSTGRES_DB=taskflow -e POSTGRES_USER=taskflow -e POSTGRES_PASSWORD=taskflow123 -p 5432:5432 -d postgres:15
   ```

3. Copy environment file:
   ```bash
   cp .env.example .env
   ```

4. Run migrations:
   ```bash
   bun run db:migrate
   ```

5. Seed the database:
   ```bash
   bun run db:seed
   ```

6. Run tests (optional):
   ```bash
   bun run test
   ```

7. Start the development server:
   ```bash
   bun run dev
   ```

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Login and get JWT token |

### Projects

| Method | Endpoint | Description |
|---|---|---|
| GET | `/projects` | List user's projects (with pagination) |
| POST | `/projects` | Create a new project |
| GET | `/projects/:id` | Get project details with tasks |
| PATCH | `/projects/:id` | Update project (owner only) |
| DELETE | `/projects/:id` | Delete project (owner only) |
| GET | `/projects/:id/tasks` | List project tasks with filters (with pagination) |
| POST | `/projects/:id/tasks` | Create a new task |
| GET | `/projects/:id/stats` | **Bonus**: Task counts by status and assignee |

### Tasks

| Method | Endpoint | Description |
|---|---|---|
| PATCH | `/tasks/:id` | Update task details |
| DELETE | `/tasks/:id` | Delete task |

### Health Check

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | API health check |

## Authentication

All endpoints except `/auth/*` and `/health` require authentication. Include the JWT token in the `Authorization` header:

```
Authorization: Bearer <your-jwt-token>
```

## Test Credentials

After running the seed script, you can log in with:

- **Email**: `test@example.com`
- **Password**: `password123`

## Database Schema

### User
- `id`: UUID (Primary Key)
- `name`: String (Required)
- `email`: String (Required, Unique)
- `password`: String (Hashed, Required)
- `created_at`: Timestamp

### Project
- `id`: UUID (Primary Key)
- `name`: String (Required)
- `description`: String (Optional)
- `owner_id`: UUID → User
- `created_at`: Timestamp

### Task
- `id`: UUID (Primary Key)
- `title`: String (Required)
- `description`: String (Optional)
- `status`: Enum (TODO, IN_PROGRESS, DONE)
- `priority`: Enum (LOW, MEDIUM, HIGH)
- `project_id`: UUID → Project
- `assignee_id`: UUID → User (Nullable)
- `due_date`: Date (Optional)
- `created_at`: Timestamp
- `updated_at`: Timestamp

## Development

### Available Scripts

- `bun run dev` - Start development server
- `bun run build` - Build for production
- `bun run start` - Start production server
- `bun run db:migrate` - Run database migrations
- `bun run db:generate` - Generate Prisma client
- `bun run db:seed` - Seed database with test data

### Project Structure

```
backend/
├── src/
│   ├── middleware/
│   │   └── auth.ts          # Authentication middleware
│   ├── routes/
│   │   ├── auth/
│   │   │   └── route.ts     # Auth endpoints
│   │   ├── project/
│   │   │   └── route.ts     # Project endpoints
│   │   └── tasks/
│   │       └── route.ts     # Task endpoints
│   └── utils/
│       └── jwt.ts           # JWT utilities
├── prisma/
│   ├── schema.prisma        # Database schema
│   ├── seed.ts             # Database seeding
│   └── migrations/         # Database migrations
├── Dockerfile              # Docker build
├── docker-compose.yml      # Docker services
├── package.json
├── tsconfig.json
└── index.ts               # Application entry point
```

## API Examples

### Register User
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Get Projects
```bash
curl -H "Authorization: Bearer <token>" \
  http://localhost:3000/projects
```

## Error Responses

The API returns structured error responses:

```json
{
  "error": "validation failed",
  "fields": {
    "email": "is required"
  }
}
```

Common HTTP status codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (invalid/missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `JWT_SECRET` | Secret key for JWT signing | Required |
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment mode | development |

## Deployment

1. Build the Docker image:
   ```bash
   docker build -t taskflow-backend .
   ```

2. Run with Docker Compose:
   ```bash
   docker compose up -d
   ```

3. Check health:
   ```bash
   curl http://localhost:3000/health
   ```

## Contributing

1. Follow the existing code style
2. Add tests for new features
3. Update documentation
4. Ensure all tests pass before submitting PR

## License

This project is part of the TaskFlow assignment.
