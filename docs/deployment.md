# AURA customer and seller app

The storefront and seller portal use the same FastAPI and MongoDB backend:

- Customer storefront: `/`
- Seller portal: `/admin.html`
- API health check: `/api/`

## Local development

1. In MongoDB Atlas, create a staging project/cluster, a database user with
   access only to the staging database, and a network access rule for your
   current development IP. Do not use the production database or allow
   `0.0.0.0/0` for production.
2. Copy `.env.example` to `.env` and set `MONGO_URL` to the Atlas connection
   string. Keep the URI private and `.env` out of Git. Use a unique random
   `JWT_SECRET` (at least 32 characters) and a strong seller password.
3. Keep `DB_NAME=aura_staging`, `FRONTEND_URL=http://127.0.0.1:5173`, and
   `COOKIE_SECURE=false` for local HTTP development.
4. Install Python dependencies if needed:

   ```powershell
   .venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

5. Start the API in one terminal:

   ```powershell
   .venv\Scripts\python.exe -m uvicorn server:app --host 127.0.0.1 --port 8000
   ```

6. Start the Vite app in another terminal:

   ```powershell
   npm start
   ```

7. Open `http://localhost:5173/` for customers and
   `http://localhost:5173/admin.html` for the seller. The API client follows
   the page's loopback hostname, so `localhost` and `127.0.0.1` stay aligned.

The backend stores customer accounts in MongoDB's `users` collection. Passwords
are bcrypt hashes; the email index is unique; phone numbers and addresses are
normalized; saved addresses and wishlist IDs are bounded and validated. Orders
are stored separately and linked to the signed-in customer when available.

## Production deployment

1. Deploy the API service from the repository's `Dockerfile` to Railway.
2. Configure Railway variables without committing or sharing their values:
   - `MONGO_URL` and `DB_NAME` for the production Atlas database
   - `JWT_SECRET` with a unique, random secret
   - `COOKIE_SECURE=true`
   - `FRONTEND_URL` set to the HTTPS storefront origin
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD` for seller sign-in
   - Cashfree and Cloudinary variables when those features are enabled
3. Confirm `https://<api-host>/api/` returns `{"message":"AURA API live"}`.
   The backend must be healthy before account login, checkout, or seller
   management can work.
4. Deploy the storefront and admin page to Vercel. Its `/api/*` rewrite should
   target the healthy Railway API. This same-origin proxy is preferred for
   secure cookie-based accounts.
5. If deploying to GitHub Pages instead, set the repository variable
   `VITE_API_URL` to the HTTPS API origin. GitHub Pages cannot proxy API
   requests; cross-site cookie restrictions can make sign-in less reliable
   than the Vercel same-origin setup.

The API intentionally does not create default customer accounts or stock.
Seller account creation requires the configured admin credentials; if those
are absent, customer APIs can still start, but seller sign-in remains disabled.
Never use real customer data for staging tests.

## End-to-end smoke test

1. Confirm `/api/` returns the API health message and the storefront shows the
   live catalog. If the API is unavailable, the storefront shows clearly
   labeled demo products with cart and checkout disabled; do not treat these
   samples as inventory.
2. Register a staging customer, sign out, and sign back in. Verify the profile
   and saved addresses persist after refresh.
3. Sign in to `/admin.html`, publish a demo product, and add real test stock.
   Verify customers can see it, add it to the bag, and place a COD test order.
4. Check the customer's order history and the seller's order list. Confirm the
   order is associated with that customer and appears only to the seller.
5. Keep Cashfree in sandbox until payment creation, success, failure, and
   stock-release paths have been tested. Do not test payments with real cards.
