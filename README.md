# Shringar General Store Frontend

Next.js App Router frontend for Shringar General Store, a retail and e-commerce storefront based in Kamareddy, Telangana. The repository includes the customer-facing website and a separate Next.js admin panel.

## Current Implementation Status

The frontend is a hybrid implementation:

- The homepage category cards, desktop/mobile collection navigation, and category
  pages use active category data from the backend API.
- Static product details and some other customer catalogue components still use
  local demo data.
- The backend-backed catalogue, banner, reel, review, customer, inventory, and admin APIs are integrated in the relevant screens.
- Customer login/signup is currently implemented as a browser-only demo flow; the backend OTP API exists separately.
- Cart and wishlist state are persisted in browser `localStorage`.
- Admin order and coupon screens are currently demo/localStorage-backed.
- Checkout, address management, Razorpay payment processing, and order tracking are planned or only partially present.

## Technology Stack

- Next.js 16.4.6, App Router
- React 19.3.0
- JavaScript
- Tailwind CSS 4.3.3
- Framer Motion 14.14.0
- Lucide React 1.82.0
- React Icons 5.5.0
- Sonner 2.0.8
- ESLint 9

No React Query package is currently installed in `package.json`, and no checkout/payment SDK is installed in the frontend.

## Getting Started

Requirements:

- Node.js 20 or newer
- A running `sgs-backend` instance

```bash
cd sgs-frontend
npm install
cp .env.example .env
npm run dev
```

The default development URL is `http://localhost:3000`.

## Environment Variables

Public environment variables:

```env
NEXT_PUBLIC_API_URL=http://localhost:5050/api
```

`NEXT_PUBLIC_API_URL` is required by `src/lib/apiClient.js`. It is the API prefix used for backend requests and must not include a trailing slash.

Do not put backend secrets or private credentials in frontend environment variables.

## Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |

## Project Structure

```text
sgs-frontend/
├── public/
│   ├── logo/
│   ├── images/
│   └── staffarc-logo.avif
├── src/
│   ├── app/
│   │   ├── layout.js
│   │   ├── page.js
│   │   ├── about/
│   │   ├── account/
│   │   ├── cart/
│   │   ├── category/[slug]/
│   │   ├── contact/
│   │   ├── faq/
│   │   ├── login/
│   │   ├── privacy-policy/
│   │   ├── product/[slug]/
│   │   ├── products/
│   │   ├── signup/
│   │   ├── shop/
│   │   ├── terms/
│   │   ├── wishlist/
│   │   └── admin/
│   ├── components/
│   │   ├── account/
│   │   ├── auth/
│   │   ├── admin/
│   │   ├── cart/
│   │   ├── category/
│   │   ├── common/
│   │   ├── contact/
│   │   ├── faq/
│   │   ├── home/
│   │   ├── layout/
│   │   ├── legal/
│   │   ├── product/
│   │   ├── shop/
│   │   └── providers/
│   ├── context/
│   │   ├── CartContext.jsx
│   │   ├── CategoriesContext.jsx
│   │   └── WishlistContext.jsx
│   ├── data/
│   │   ├── accountData.js
│   │   ├── categories.js
│   │   ├── mockUsers.js
│   │   ├── products.js
│   │   └── storeData.js
│   ├── lib/
│   │   ├── apiClient.js
│   │   ├── auth.js
│   │   ├── whatsapp.js
│   │   └── admin/
│   └── utils/
│       └── createLocalStorageStore.js
├── .env.example
├── jsconfig.json
├── next.config.mjs
├── package.json
└── README.md
```

## Customer Routes

| Route | Implementation |
| --- | --- |
| `/` | Homepage with API-backed banners, reels, products, categories, and approved reviews where integrated |
| `/about` | Store/about page |
| `/account` | Customer account UI; part of it still uses mock account/order/address data |
| `/cart` | Browser-local cart |
| `/category/[slug]` | Backend category, active banners/subcategories, and filtered products |
| `/contact` | Store contact and location information |
| `/faq` | FAQ page |
| `/login` | Browser-only demo OTP login |
| `/privacy-policy` | Privacy policy |
| `/product/[slug]` | Static/mock product details and variants |
| `/products` | Existing product catalogue and search results |
| `/shop` | Backend-backed product catalogue with category/search/sort filters and infinite scrolling |
| `/signup` | Browser-only demo account signup |
| `/terms` | Terms and conditions |
| `/wishlist` | Browser-local wishlist |

## Configured Categories

Active storefront categories are fetched from `GET /api/categories` and ordered
by their backend display order. Category detail routes fetch by slug, then load
active products and subcategories from the backend. The initial seed set is:

- Imitation Jewellery
- Baby Cradles
- Fancy Costumes
- Cosmetics
- General Store
- Glass Bangles

New categories and their presentation order are managed in the admin category
screen. Categories without an image use the shared `/images/product.png`
placeholder.

## Customer Features

### Homepage

- API-backed homepage banner carousel
- API-backed active category cards
- API-backed Instagram Reels
- API-backed approved customer reviews
- Responsive mobile navigation
- Fixed, safe-area-aware mobile bottom navigation; the Shop item links to `/shop`
- Floating WhatsApp remains desktop-only and shares the bottom navigation chat URL

### Catalogue

- API-backed category and subcategory navigation
- Category product lists and filters use active backend records
- The Shop page fetches 20 available products per page and appends further pages as the customer scrolls
- Shop search, category filters, and supported product sorting reset the loaded results
- Static product detail data remains in place
- Product variant display
- Search/filter controls in existing category components
- Backend product, category, subcategory, image, and variant APIs are available in the backend

### Cart and Wishlist

- Browser `localStorage` persistence
- Add, remove, increase, decrease, and clear cart actions
- Variant-aware cart entries
- Wishlist add/remove/toggle actions
- Checkout UI is not implemented; the cart currently reports checkout as coming soon

### Authentication

The customer implementation is currently split:

**Frontend demo flow**

- Email or signup details are collected by the existing auth components.
- A fixed demo OTP `123456` is used by `src/lib/auth.js`.
- Demo users and the authenticated customer object are stored in `localStorage`.

**Backend flow**

- Signup/login OTP request endpoints exist.
- OTP verification uses PostgreSQL, bcrypt-hashed OTP records, HTTP-only JWT cookies, and SMTP.
- Suspended customers are rejected by login and protected customer middleware.
- The frontend demo login/signup components do not yet call these backend OTP APIs consistently.

### Account

The account page UI exists, but much of its profile, order, and address content still comes from `src/data/accountData.js`. Backend customer details/status and customer order APIs exist separately.

### Reviews

- Approved public reviews are fetched from `/api/reviews`.
- A logged-out customer is redirected to `/login` before submitting a review.
- The review form supports product, rating, title, and comment.
- A submitted review is pending until an admin approves it.

### Admin Panel

The separate `/admin` layout contains:

- Dashboard
- Login
- Products
- Categories
- Subcategories
- Inventory
- Orders
- Customers
- Reviews
- Coupons
- Banners
- Instagram Reels

Admin authentication uses the backend HTTP-only admin session cookie. Several admin modules are now API-backed, including categories, subcategories, products, inventory, banners, reels, reviews, and customers. Orders and coupons remain localStorage/demo implementations.

## API Integration

`src/lib/apiClient.js`:

- Reads `NEXT_PUBLIC_API_URL`
- Builds URLs relative to that API prefix
- Sends browser cookies with `credentials: "include"`
- Sends JSON or `FormData` request bodies
- Converts backend `{ success, message, data/errors }` responses into `ApiError`
- Preserves backend messages for supported 4xx/5xx errors

The frontend does not expose backend secrets.

## Payments and Checkout

There is no implemented checkout page or Razorpay frontend integration. The Razorpay and Razorpay secret values may be present in backend configuration, but no payment/order endpoints are implemented by the backend yet.

## Deployment

No deployment provider configuration is included in this repository. Deploy as a standard Next.js application and configure `NEXT_PUBLIC_API_URL` for the deployed backend.

## Production-Gap Summary

- Static product/category data may differ from PostgreSQL data.
- Customer login/signup is not yet fully connected to the backend OTP flow.
- Checkout, payments, invoices, and shipping are not implemented.
- Coupon and order admin UIs remain demo/localStorage-backed.
- The frontend account page still contains mock order/address/profile content.
