# E-Commerce Microservices System

An e-commerce platform built with NestJS microservices, RabbitMQ, PostgreSQL, and Next.js. Services communicate asynchronously via events, ensuring loose coupling and scalability.

## What's Inside

- **Product & Order Service** - Manages products and order creation
- **Customer Service** - Handles customer profiles and order history
- **Auth Service** - User authentication with JWT
- **API Gateway** - Single entry point for all requests
- **Frontend** - Next.js app for browsing products, cart, and checkout

## Tech Stack

- **Backend**: NestJS, TypeORM, PostgreSQL
- **Message Broker**: RabbitMQ
- **Frontend**: Next.js, Tailwind CSS, Zustand
- **Auth**: JWT, Passport.js

## Setup

### Prerequisites
- Node.js 22+ and pnpm
- PostgreSQL 15+ and RabbitMQ 3.x (or use Docker)

### Installation

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Start infrastructure** (PostgreSQL, RabbitMQ, Redis, Adminer):
   ```bash
   pnpm start:infra
   ```
   Databases are auto-created on first run.

3. **Configure environment variables** - Copy `.env.example` files to `.env` in each service directory:
   - `services/api-gateway/.env.example` → `services/api-gateway/.env`
   - `services/auth-service/.env.example` → `services/auth-service/.env`
   - `services/product-order-service/.env.example` → `services/product-order-service/.env`
   - `services/customer-service/.env.example` → `services/customer-service/.env`
   - `frontend/.env.example` → `frontend/.env.local`
   
   Update database passwords and JWT secrets as needed.

4. **Start all services**:
   ```bash
   pnpm dev
   ```
   This runs all services in parallel using Turborepo.

### Access Points

- **Frontend**: http://localhost:3004
- **API Gateway**: http://localhost:3000
- **Swagger Docs**: 
  - Product-Order: http://localhost:3001/api
  - Customer: http://localhost:3002/api
  - Auth: http://localhost:3003/api
  - API Gateway: http://localhost:3000/api
- **RabbitMQ Management**: http://localhost:15672 (guest/guest)
- **Adminer** (DB UI): http://localhost:8080

### Optional: Migrations & Seeding

```bash
# Run migrations for all services
pnpm migration:run:all

# Seed sample data for all services
pnpm seed:all
```

## Documentation

- [Architecture](./docs/architecture.md) - System design and event flows
- [Design Decisions](./docs/design-decisions.md) - Why i chose these technologies and patterns
- API Documentation - Available via Swagger at `/api` endpoint on each service

## How It Works

When a user places an order:
1. Frontend sends request to API Gateway
2. API Gateway routes to Product-Order Service
3. Order is created and `OrderCreated` event is published to RabbitMQ
4. Customer Service consumes the event and creates order history
5. User can view order history in the frontend

All services are independent and communicate only through events - no direct HTTP calls between services.

## Project Structure

```
├── services/
│   ├── api-gateway/      # Request routing and auth
│   ├── auth-service/      # User authentication
│   ├── product-order-service/  # Products and orders
│   └── customer-service/  # Customers and order history
├── frontend/              # Next.js frontend
├── infrastructure/        # Docker compose for databases
└── docs/                  # Documentation
```

