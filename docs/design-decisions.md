# Design Decisions

This document explains the key architectural and technology decisions made while building this e-commerce microservices system.

## Package Manager: pnpm

**Why pnpm over npm/yarn?**

1. **Disk Space Efficiency**: pnpm uses a content-addressable store, so packages are stored once and hard-linked. In a monorepo with multiple services sharing dependencies, this saves significant disk space.

2. **Strict Dependency Resolution**: pnpm prevents phantom dependencies (accessing packages not declared in package.json), which catches bugs early.

3. **Fast Installation**: Symlinks make installation faster, especially in monorepos where many packages share dependencies.

4. **Monorepo Support**: Built-in workspace support with `pnpm-workspace.yaml` makes managing multiple packages seamless.

5. **Better for Microservices**: Each service can have its own dependencies while sharing common ones efficiently.

## Monorepo Structure

**Why a monorepo instead of separate repositories?**

1. **Code Sharing**: Easy to share types, utilities, and configurations across services without publishing packages.

2. **Atomic Changes**: Can update multiple services in a single commit, ensuring consistency.

3. **Simplified Development**: One `pnpm install` sets up everything. One `pnpm dev` runs all services.

4. **Consistent Tooling**: Same ESLint, Prettier, TypeScript configs across all services.

5. **Easier Refactoring**: Rename a type or interface and update all services in one go.

**Structure:**
```
├── services/          # All microservices
├── frontend/          # Next.js frontend
├── infrastructure/    # Docker compose for shared infrastructure
└── docs/              # Documentation
```

This keeps related code together while maintaining clear boundaries between services.

## Build System: Turborepo

**Why Turborepo?**

1. **Parallel Execution**: Runs builds, tests, and dev servers in parallel, saving time.

2. **Intelligent Caching**: Only rebuilds what changed. If Product Service didn't change, it won't rebuild.

3. **Task Dependencies**: Automatically handles build order (e.g., build dependencies before dependents).

4. **Remote Caching**: Can share cache across team members and CI/CD (future enhancement).

5. **Zero Config**: Works out of the box with minimal configuration.

## Event-Driven Architecture

**Why RabbitMQ instead of direct HTTP calls?**

1. **Loose Coupling**: Services don't need to know about each other. They just publish/consume events.

2. **Resilience**: If Customer Service is down, orders can still be created. Events will be processed when it comes back.

3. **Scalability**: Can scale consumers independently. Add more Customer Service instances to process events faster.

4. **Asynchronous Processing**: Non-blocking operations. Order creation doesn't wait for order history creation.

5. **Event Sourcing Ready**: Easy to add event sourcing later if needed.

**Trade-off**: Eventual consistency instead of immediate consistency. We accept that customer profile might be created a few milliseconds after user registration.

## Database Per Service

**Why separate databases instead of shared database?**

1. **True Independence**: Each service owns its data. Can change schema without affecting others.

2. **Technology Flexibility**: Could use different databases for different services (e.g., MongoDB for Customer, PostgreSQL for Orders).

3. **Scalability**: Scale databases independently based on load.

4. **Security**: Services can't accidentally access other services' data.

5. **Deployment**: Can deploy database migrations per service without coordinating with others.

**Databases:**
- `auth_db` - User credentials (Auth Service)
- `product_order_db` - Products and orders (Product-Order Service)
- `customer_db` - Customer profiles and order history (Customer Service)

## API Gateway Pattern

**Why an API Gateway?**

1. **Single Entry Point**: Frontend only needs to know one URL.

2. **Authentication Centralization**: JWT validation happens once at the gateway, not in every service.

3. **Request Routing**: Gateway routes `/products` to Product Service, `/customers` to Customer Service automatically.

4. **Future Enhancements**: Easy to add rate limiting, request logging, API versioning at one place.

5. **CORS Handling**: Configure CORS once instead of in every service.

## NestJS Framework

**Why NestJS for microservices?**

1. **TypeScript First**: Full type safety, better IDE support, catches errors at compile time.

2. **Modular Architecture**: Built-in dependency injection and modules make code organized and testable.

3. **Decorators**: Clean, declarative code with decorators for routes, validation, etc.

4. **Built-in Features**: Swagger, validation, guards, interceptors - all included.

5. **Microservices Ready**: Built-in support for message patterns, gRPC, RabbitMQ.

6. **Enterprise Patterns**: Follows SOLID principles, encourages best practices.

## TypeORM

**Why TypeORM over Prisma or raw SQL?**

1. **TypeScript Integration**: Entities are TypeScript classes with decorators, full type safety.

2. **Migrations**: Built-in migration system, easy to version database schema.

3. **Relations**: Easy to define and query relationships between entities.

4. **Active Record Pattern**: Entities can have methods, making domain logic clear.

5. **Mature**: Well-tested, widely used, good documentation.

## Next.js for Frontend

**Why Next.js?**

1. **Server Components**: Can fetch data on server, reducing client-side complexity.

2. **API Routes**: Could add API routes if needed (though we use microservices).

3. **Built-in Optimization**: Image optimization, code splitting, automatic.

4. **TypeScript Support**: First-class TypeScript support.

5. **Modern React**: Uses latest React features, App Router for better routing.

## State Management: Zustand

**Why Zustand over Redux or Context API?**

1. **Simple**: Minimal boilerplate, easy to understand.

2. **Small Bundle**: Tiny library, doesn't bloat the app.

3. **TypeScript Friendly**: Excellent TypeScript support.

4. **Persistence**: Built-in middleware for localStorage persistence (used for cart).

5. **No Providers**: No need to wrap app in providers, cleaner component tree.

## Docker Compose for Infrastructure

**Why Docker Compose?**

1. **Consistency**: Same PostgreSQL and RabbitMQ versions for everyone.

2. **Easy Setup**: One command starts all infrastructure.

3. **Isolation**: Doesn't pollute local machine with database installations.

4. **Reproducible**: Same environment in dev, staging, production.

5. **Init Scripts**: Can run database initialization scripts automatically.

## Separate Auth Service

**Why not integrate auth into Customer Service?**

1. **Single Responsibility**: Auth handles authentication, Customer handles profiles.

2. **Security**: Auth service can be more locked down, fewer endpoints exposed.

3. **Scalability**: Can scale auth independently (might need more auth capacity than customer management).

4. **Future Flexibility**: Could add OAuth, 2FA, etc. without touching customer logic.

5. **Clear Boundaries**: Authentication vs. customer data management are different concerns.

## Event-Driven Registration Flow

**Why publish UserRegistered event instead of direct HTTP call?**

1. **Decoupling**: Auth Service doesn't depend on Customer Service being available.

2. **Resilience**: If Customer Service is down during registration, user can still register. Profile created when service recovers.

3. **Scalability**: Can have multiple consumers of UserRegistered event (e.g., send welcome email, create analytics record).

4. **Consistency**: Same pattern as OrderCreated event, consistent architecture.

**Trade-off**: User might need to wait a moment for profile to be available. We handle this with retry logic in the frontend.

## No Cart Service

**Why cart in localStorage instead of a database?**

1. **Simplicity**: Cart is temporary, doesn't need persistence across devices.

2. **Performance**: No API calls for add/remove items, instant updates.

3. **Offline Support**: Works even if backend is down (can't checkout, but can add items).

4. **User Privacy**: Cart data stays on user's device.

**Future Enhancement**: Could add Cart Service if we need cart sync across devices or abandoned cart recovery.

## Port Allocation

**Why these specific ports?**

- **3000**: API Gateway (standard HTTP port range, easy to remember)
- **3001-3003**: Backend services (sequential, easy to remember)
- **3004**: Frontend (avoids conflict with API Gateway)
- **5432**: PostgreSQL (standard)
- **5672**: RabbitMQ AMQP (standard)
- **15672**: RabbitMQ Management (standard)
- **6379**: Redis (standard)
- **8080**: Adminer (common web port)

This keeps ports organized and avoids conflicts.

## TypeScript Strict Mode

**Why strict TypeScript?**

1. **Catch Bugs Early**: Type errors caught at compile time, not runtime.

2. **Better Refactoring**: IDE can safely rename and refactor with confidence.

3. **Self-Documenting**: Types serve as documentation.

4. **Team Collaboration**: Clear contracts between functions and services.

5. **Microservices**: Especially important in microservices where services communicate via APIs - types ensure contracts are correct.

## Summary

These decisions prioritize:
- **Developer Experience**: Easy to set up, develop, and maintain
- **Scalability**: Can scale services independently
- **Resilience**: System continues working even if some services fail
- **Type Safety**: Catch errors early with TypeScript
- **Simplicity**: Use tools that reduce complexity, not add it

Every decision has trade-offs, but these choices balance development speed, maintainability, and production readiness.

