# Freaky Fashion

Web API and frontend for the e-commerce site **Freaky Fashion**, built for the group project in *Backend-utveckling 2*. The project covers both the G and the VG requirements.

| Part | Tech |
| --- | --- |
| Backend | ASP.NET Core 10 Web API (C#), Entity Framework Core 10, SQL Server |
| Auth | JWT bearer tokens, password hashing with ASP.NET Core Identity's `PasswordHasher` |
| Docs | OpenAPI + Scalar |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS |

## Project structure

```
backend/
  FreakyFashion.Api/
    Controllers/   Products, Categories, Carts, Auth
    Data/          AppDbContext + DbSeeder (example data and admin user)
    Dtos/          Everything the API sends/receives (entities are never exposed)
    Entities/      Product, Category, Cart, CartItem, User
    Extensions/    Entity → DTO mapping, OpenAPI JWT setup
    Migrations/    EF Core migrations
    Services/      SlugGenerator, TokenService (JWT)
    FreakyFashion.Api.http   Ready-made requests for every endpoint
frontend/
  src/app/         Pages: start page, product, category, cart, login, admin
  src/components/  UI components, CartProvider, AuthProvider, admin views
  src/lib/         API client (api.ts), types, JSON Patch helper
docker-compose.yml SQL Server for local development
```

## Getting started

### 1. Start SQL Server

With Docker:

```bash
docker compose up -d
```

Without Docker, use your own SQL Server (e.g. SQL Server Express or LocalDB) and change `ConnectionStrings:DefaultConnection` in `backend/FreakyFashion.Api/appsettings.json`. Example for LocalDB:

```
Server=(localdb)\\MSSQLLocalDB;Database=FreakyFashion;Trusted_Connection=True;TrustServerCertificate=True
```

### 2. Start the API

Requires the [.NET 10 SDK](https://dotnet.microsoft.com/download).

```bash
cd backend/FreakyFashion.Api
dotnet run --launch-profile http
```

On start-up the API applies the EF Core migrations, creates the database, and seeds 5 categories, 12 products and an admin user.

- API: http://localhost:5186
- API docs (Scalar): http://localhost:5186/scalar
- OpenAPI JSON: http://localhost:5186/openapi/v1.json

**Admin login (development):** `admin` / `FreakyAdmin123!` (set in `appsettings.Development.json`).

### 3. Start the frontend

Requires Node.js 20+.

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000.

## API overview

Endpoints marked 🔒 need the header `Authorization: Bearer <access_token>` (get a token from `POST /api/auth/login`).

### Products

| Method | Endpoint | Description | Responses |
| --- | --- | --- | --- |
| GET | `/api/products?page=1&pageSize=10` | Paginated list (defaults: page 1, 10 per page, max 100). Total count is in the `X-Total-Count` header. | 200, 400 |
| GET | `/api/products/{id}` | Product by id | 200, 404 |
| GET | `/api/products?slug={slug}` | List with 0 or 1 products | 200 |
| POST | `/api/products` 🔒 | Create product. Body: `name`, `description`, `price`, `image`, optional `categories: [ids]`. Slug is generated. | 201, 400, 401 |
| PATCH | `/api/products/{id}` 🔒 | JSON Patch (everything except id). Slug follows the name. Returns the full product. | 200, 400, 401, 404 |
| DELETE | `/api/products/{id}` 🔒 | Delete product | 204, 401, 404 |

### Categories

| Method | Endpoint | Description | Responses |
| --- | --- | --- | --- |
| GET | `/api/categories` | All categories including their products | 200 |
| GET | `/api/categories/{id}` | Category by id, including products | 200, 404 |
| GET | `/api/categories?slug={slug}` | List with 0 or 1 categories | 200 |
| POST | `/api/categories` 🔒 | Create category. Body: `name`, `image`. Slug is generated. | 201, 400, 401 |
| PATCH | `/api/categories/{id}` 🔒 | JSON Patch (everything except id) | 204, 400, 401, 404 |
| DELETE | `/api/categories/{id}` 🔒 | Delete category (products are kept) | 204, 401, 404 |
| POST | `/api/categories/{categoryId}/products/{productId}` 🔒 | Add a product to a category (extra) | 204, 401, 404 |
| DELETE | `/api/categories/{categoryId}/products/{productId}` 🔒 | Remove a product from a category | 204, 401, 404 |

### Cart

Carts are anonymous. The frontend creates a cart once and stores its id (a GUID) in `localStorage`.

| Method | Endpoint | Description | Responses |
| --- | --- | --- | --- |
| POST | `/api/carts` | Create an empty cart | 201 |
| GET | `/api/carts/{cartId}` | Cart with items, item count and total | 200, 404 |
| POST | `/api/carts/{cartId}/items` | Add product `{ "productId": 1, "quantity": 1 }`; increases quantity if already in cart | 200, 400, 404 |
| PUT | `/api/carts/{cartId}/items/{productId}` | Set quantity `{ "quantity": 3 }` (1–99) | 200, 400, 404 |
| DELETE | `/api/carts/{cartId}/items/{productId}` | Remove product from cart | 200, 404 |
| DELETE | `/api/carts/{cartId}` | Delete cart | 204, 404 |

### Auth

| Method | Endpoint | Description | Responses |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | `{ "username", "password" }` → `{ "access_token", "token_type": "Bearer", "expires_in": 3600 }` | 200, 400, 401 |

### JSON Patch example

```http
PATCH /api/products/1
Authorization: Bearer <token>
Content-Type: application/json-patch+json

[
  { "op": "replace", "path": "/name", "value": "Svart T-shirt Deluxe" },
  { "op": "replace", "path": "/price", "value": 249 }
]
```

## Design decisions

- **DTOs everywhere.** Controllers return `ProductDto`/`CategoryDto`/`CartDto` and accept `Create…Dto`/`Update…Dto`. Entities stay inside the server.
- **Validation** uses data annotations on the DTOs. `[ApiController]` turns failures into the standard `400` problem-details response. PATCH applies the patch to an `Update…Dto`, validates it, then copies the values to the entity, so a patch can't produce an invalid product.
- **URL slugs** are generated on the backend (`SlugGenerator`): `"Grön Tröja"` → `gron-troja`. They are unique: a duplicate becomes `-2`, `-3`, and so on. The slug is regenerated when the name changes.
- **Products ↔ categories** is a many-to-many relationship (join table `ProductCategory`). Deleting a category doesn't delete its products.
- **Cart in the database.** Cart and cart items are stored in SQL Server; the cart id is a GUID, so it can't be guessed. Deleting a product also removes it from carts (cascade delete).
- **Passwords** are stored only as salted hashes (`PasswordHasher<User>`). Login returns the same 401 message for an unknown user and a wrong password.
- **Secrets.** The JWT signing key and admin password in `appsettings.Development.json` are for local development only. In production they should come from user secrets or environment variables.
