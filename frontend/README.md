# StockFlow Frontend

The StockFlow frontend provides authenticated interfaces for inventory, products, categories, warehouses, stock movements, customers, and orders. It is a React 19 and TypeScript single-page application built with Vite. React Router handles client-side routes, TanStack Query manages server state, and Tailwind CSS provides styling.

Authentication is managed through an authentication context and protected routes. The frontend stores its authentication session in `sessionStorage`, which is accessible to JavaScript. API requests use the base URL configured by `VITE_API_BASE_URL`.

The backend API must be running and reachable at that URL for the application to load data and perform operations. The default API base URL is `http://localhost:3000/api/v1`.

## Setup

From the `frontend` directory, install dependencies:

```bash
npm ci
```

Copy `.env.example` to `.env.local` and adjust the API URL if needed:

```powershell
Copy-Item .env.example .env.local
```

The default value is:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

Start the Vite development server:

```bash
npm run dev
```

## Routes

All routes except `/login` require authentication. Route-level role restrictions and additional operation permissions are:

| Route              | Access                     |
| ------------------ | -------------------------- |
| `/login`           | Public login page          |
| `/`                | Authenticated users        |
| `/products`        | Authenticated users        |
| `/categories`      | Authenticated users        |
| `/categories/:id`  | Authenticated users        |
| `/warehouses`      | Authenticated users        |
| `/inventory`       | Authenticated users        |
| `/stock-movements` | `ADMIN`, `WAREHOUSE_STAFF` |
| `/customers`       | `ADMIN`, `SALES_STAFF`     |
| `/orders`          | Authenticated users        |

No additional role guard is configured for the other protected routes; they require authentication, and further operation permissions are enforced by the application and API.

## Scripts

Run these commands from the `frontend` directory:

| Command                 | Description                                      |
| ----------------------- | ------------------------------------------------ |
| `npm run dev`           | Start the Vite development server                |
| `npm run lint`          | Run ESLint                                       |
| `npm test`              | Run tests with Vitest                            |
| `npm run test:coverage` | Run Vitest with coverage reporting               |
| `npm run build`         | Type-check and build the frontend for production |
| `npm run preview`       | Preview the production build locally             |

Frontend tests use Vitest, Testing Library, and MSW.
