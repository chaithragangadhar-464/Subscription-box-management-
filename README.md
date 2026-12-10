# Bloomclub — Subscription Hub

A starter full-stack subscription business dashboard. It manages:
- Products and recurring subscription plans
- Subscribers and subscription status
- Payment records (record keeping, not payment processing)
- Delivery schedules and delivery status

## Tech stack
- Frontend: HTML, CSS, vanilla JavaScript
- Backend: Node.js + Express
- Database: Supabase (PostgreSQL)

## 1. Requirements
Install Node.js (LTS) and create a Supabase project at https://supabase.com.

## 2. Set up Supabase
1. Open your Supabase project.
2. Go to **SQL Editor**.
3. Open `supabase/schema.sql`, copy all SQL, and run it.
4. In **Project Settings → API**, copy the Project URL and the `service_role` key.

## 3. Configure environment variables
In the project folder, make a copy of `.env.example` and name it `.env`.
Add your Supabase URL and service-role key:

```env
PORT=5000
SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
```

**Important:** The service-role key bypasses Row Level Security. Keep it only in `.env` on the server. Never put it in `public/app.js`, HTML, GitHub, or any browser code. Do not commit `.env`.

## 4. Install and run
Open a terminal in this project folder:

```bash
npm install
npm run dev
```

Then visit http://localhost:5000.

## 5. Try the dashboard
1. Add a product.
2. Add a subscriber and choose that product.
3. Record a payment.
4. Schedule a delivery.
5. Change subscriber or delivery status from the tables.

## API routes
| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Server and Supabase configuration status |
| GET, POST | `/api/products` | List or create products |
| DELETE | `/api/products/:id` | Delete a product |
| GET, POST | `/api/subscribers` | List or create subscribers |
| PATCH | `/api/subscribers/:id/status` | Update subscriber status |
| GET, POST | `/api/payments` | List or record payments |
| GET, POST | `/api/deliveries` | List or schedule deliveries |
| PATCH | `/api/deliveries/:id/status` | Update delivery status |

## Important production notes
This is a learning/demo starter, not a production-ready SaaS application:
- There is no login/authentication yet. Add Supabase Auth and server-side authorization before deployment.
- The Express server currently uses the Supabase service-role key, so protect the server and add authentication before exposing it publicly.
- Payment entries are manual records only. To accept real payments, integrate a provider such as Razorpay or Stripe on the server, verify webhooks, and never store card details yourself.
- Add validation, rate limiting, audit logs, backups, and privacy/consent handling before using real customer information.
- Images use remote Unsplash URLs and Google Fonts, so internet access is needed for those assets.
