# Nyumbani — Kenyan groceries online

An online store for Kenyan tea, spices, flour, snacks, body care and crafts, shipped across the US from Dallas, Texas.

**What's included**

- Home page, 7 department pages, product pages and search
- Cart that remembers items in the browser
- Accounts: create account, sign in, sign out, reset password by email, order history
- Checkout as a guest or signed in, paid by card through Stripe Checkout (Apple Pay and Google Pay work through Stripe too)
- Orders saved to the database and marked paid by a Stripe webhook; stock goes down automatically if you track it
- Admin page (`/admin`) to add and edit products, hide items, set stock, and mark orders shipped

**Built with:** Next.js 15, PostgreSQL with Drizzle ORM, Stripe, iron-session.

---

## 1. Run it on your computer

You need [Node.js 20+](https://nodejs.org).

```bash
npm install
cp .env.example .env
```

In `.env`, set `ADMIN_EMAILS` to your own email. Then:

```bash
npm run dev          # open http://localhost:3000
```

`npm run dev` starts a small built-in Postgres database (saved in the `.data` folder), creates the tables, adds the 7 aisles and 70 starter products the first time, and starts the site. Press Ctrl + C to stop everything. No database install is needed.

To run the site against a real database instead (for example your Neon database), put its URL in `DATABASE_URL` and use `npm run dev:remote`.

Create an account using an email listed in `ADMIN_EMAILS`, then open **/admin**.

Password-reset emails are printed in the terminal until you add a `RESEND_API_KEY`.

> **The seeded prices are samples.** Set your real prices in /admin before you go live.

## 2. Turn on payments (Stripe)

1. Create a Stripe account and stay in **test mode** at first.
2. Put your test secret key in `.env` as `STRIPE_SECRET_KEY`.
3. Install the [Stripe CLI](https://docs.stripe.com/stripe-cli), then run `npm run stripe:listen` in a second terminal. Copy the `whsec_...` secret it prints into `STRIPE_WEBHOOK_SECRET` and restart `npm run dev`.
4. Check out with the test card `4242 4242 4242 4242`, any future date and any CVC. The order shows as **paid** in /admin and in your account.

`npm run test:webhook` checks the payment webhook on its own, with no Stripe account needed.

## 3. Put it online (Vercel + Neon, both have free tiers)

1. **Database:** create a Postgres database on [Neon](https://neon.tech) (or Supabase or Vercel Postgres) and copy its connection string.
2. **Create the tables:** with `DATABASE_URL` in `.env` set to that string, run `npm run db:migrate` and `npm run db:seed` once.
3. **Hosting:** on [Vercel](https://vercel.com), choose **Add New → Project**, import this GitHub repo, and add every variable from `.env.example` under **Environment Variables**. Set `SITE_URL` to your live address, such as `https://nyumbani.shop`.
4. **Stripe webhook:** in Stripe go to **Developers → Webhooks → Add endpoint**, use `https://YOUR-SITE/api/stripe/webhook`, and choose the events `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `checkout.session.expired`. Put the signing secret in Vercel as `STRIPE_WEBHOOK_SECRET`.
5. **Emails:** add a [Resend](https://resend.com) API key and a verified sender address so customers get receipts and reset links.
6. When you're ready to take real money, switch Stripe to live mode and replace both Stripe values with the live ones.

Every push to `main` now redeploys the site automatically.

## 4. Making changes over time

| You want to… | Do this |
|---|---|
| Add or edit products, prices, stock | Use **/admin** on the live site. No code needed. |
| Use real product photos | Add the photo to `public/images/` (for example `jogoo-2kg.jpg`), push, then set the product's image to `/images/jogoo-2kg.jpg` in /admin. |
| Add a new department | Add it to `scripts/seed.ts` and run `npm run db:seed` (existing products are left alone). |
| Change colours or fonts | Edit `src/app/globals.css`. |
| Change shipping prices | Change the `SHIPPING_*` variables (in cents). |
| Edit the shipping or returns text | `src/app/help/[topic]/page.tsx` (the starter wording needs replacing with your real policy). |
| Change the database tables | Edit `src/db/schema.ts`, run `npm run db:generate`, commit the new file in `drizzle/`, then run `npm run db:migrate`. |

## Project map

```
src/app/                 pages (home, c/[slug], p/[slug], cart, login, signup, reset, account, admin)
src/app/api/checkout     creates the order and the Stripe payment page
src/app/api/stripe/webhook  marks orders paid when Stripe confirms payment
src/db/schema.ts         database tables
src/lib/                 database, sessions, email, Stripe and admin helpers
scripts/                 migrate, seed and webhook test
public/images/           product and department images
```

## Notes

- Prices are always read from the database at checkout, so they can't be changed in the browser.
- Guest orders are not attached to an account later, because emails are not verified yet. Adding email verification is a good next step.
- Sales tax is not calculated yet. [Stripe Tax](https://stripe.com/tax) can be switched on in `src/app/api/checkout/route.ts` (`automatic_tax: { enabled: true }`) once you register to collect tax.
- The product images are placeholder drawings. Replace them with photos you take or have permission to use.
