# System Architecture

## Overview

This is an event-driven microservices architecture where services communicate asynchronously via RabbitMQ. Each service owns its database and operates independently.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js)                   │
│                        Port: 3004                            │
└────────────────────────────┬────────────────────────────────┘
                             │
                             │ HTTP/REST
                             │
┌────────────────────────────▼────────────────────────────────┐
│                    API Gateway (Port 3000)                  │
│              - Request Routing                               │
│              - JWT Authentication                            │
└──────┬──────────────┬──────────────┬───────────────────────┘
       │              │              │
       │              │              │
┌──────▼──────┐  ┌─────▼──────┐  ┌───▼──────────┐
│ Auth        │  │ Product &   │  │ Customer     │
│ Service     │  │ Order       │  │ Service      │
│ (Port 3003) │  │ Service     │  │ (Port 3002)  │
│             │  │ (Port 3001) │  │              │
│ ┌─────────┐ │  │             │  │              │
│ │auth_db  │ │  │ ┌─────────┐ │  │ ┌─────────┐  │
│ └─────────┘ │  │ │order_db │ │  │ │customer │  │
└──────┬──────┘  │ └─────────┘ │  │ │_db      │  │
       │         └──────┬──────┘  │ └─────────┘  │
       │                │         └──────┬───────┘
       │                │                │
       │ Publishes      │ Publishes      │ Consumes
       │ UserRegistered │ OrderCreated   │ OrderCreated
       │                │                │ UserRegistered
       └────────────────┴────────────────┘
                        │
              ┌─────────▼──────────┐
              │   RabbitMQ         │
              │   Message Broker   │
              │                    │
              │ - order-events     │
              │ - user-events      │
              └────────────────────┘
```

## Services

### API Gateway (Port 3000)
- Routes requests to appropriate services
- Handles JWT authentication
- Single entry point for frontend

### Auth Service (Port 3003)
- User registration and login
- JWT token generation
- Publishes `UserRegistered` event

### Product-Order Service (Port 3001)
- Product CRUD operations
- Order creation
- Stock management
- Publishes `OrderCreated` event

### Customer Service (Port 3002)
- Customer profile management
- Order history tracking
- Consumes `OrderCreated` and `UserRegistered` events

## Event Flow

### User Registration
```
1. User registers → Auth Service
2. Auth Service creates user → Publishes UserRegistered event
3. Customer Service consumes event → Creates customer profile
```

### Order Placement
```
1. User places order → Product-Order Service
2. Order created → Publishes OrderCreated event
3. Customer Service consumes event → Creates order history
```

## Database Schema

### Product-Order Service
- **products**: id, name, description, price, stock, category
- **orders**: id, customerId, productId, quantity, totalPrice, status

### Customer Service
- **customers**: id, firstName, lastName, email, phone, address
- **order_history**: id, orderId, customerId, productId, quantity, totalPrice, status

### Auth Service
- **users**: id, email, password (hashed)

## Key Principles

- **Event-Driven**: Services communicate via events, not direct HTTP calls
- **Loose Coupling**: Services don't know about each other
- **Eventual Consistency**: Data syncs asynchronously
- **Idempotency**: Events can be processed multiple times safely
- **Resilience**: Retry mechanisms and dead-letter queues for failed events

