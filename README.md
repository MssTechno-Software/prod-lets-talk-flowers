
# Let's Talk Flowers 🌸

An online flower shopping platform for **Let's Talk Flowers**, serving Toronto and the Greater Toronto Area (GTA).

Built using React, Vite, JavaScript, and CSS, with BigCommerce integrated as the e-commerce backend through the Storefront GraphQL API.

---

## 1. Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend application |
| Vite | Development server and build tool |
| JavaScript | Application logic |
| CSS | Styling and responsive layouts |
| BigCommerce | E-commerce backend |
| Storefront GraphQL API | Frontend and backend communication |
| Vercel | Application hosting |

---

## 2. Project Architecture

The application uses React for the frontend and BigCommerce for e-commerce operations.

```text
Customer
   |
   v
React + Vite Frontend
   |
   v
API Integration Layer
   |
   v
/api/graphql
   |
   v
Server-side GraphQL Proxy
   |
   v
BigCommerce Storefront GraphQL API
   |
   v
BigCommerce Store
```

---

## 3. BigCommerce Integration

BigCommerce is the primary e-commerce backend. Product information, categories, cart operations, customer accounts, and checkout functionality are connected through the Storefront GraphQL API.

### 3.1 Store Configuration

The application connects to BigCommerce using:

- Store Hash
- Channel ID
- Storefront API Token

### 3.2 Product Management

Product information is retrieved directly from BigCommerce.

- Product names
- Product descriptions
- Product prices
- Product images
- Product availability
- Inventory information
- Product options
- Product variations
- Delivery date options

### 3.3 Category Management

Categories and collections are retrieved from BigCommerce.

- Main categories
- Subcategories
- Occasion categories
- Category images
- Category banners
- Category-based product collections
- Christmas collections

### 3.4 Shopping Cart

Shopping cart operations are managed through the BigCommerce Cart API.

- Create cart
- Add products
- Update quantities
- Remove products
- Select product options
- Retrieve cart information

The cart ID is maintained in the browser.

### 3.5 Checkout

Checkout happens on this site at `/checkout` (signed-in customers). Nobody is redirected to the
BigCommerce storefront.

1. Contact details, delivery address and recipient, and billing address are entered on the page.
2. Delivery options, delivery charges, discounts and taxes come from BigCommerce for the address entered
   (Storefront GraphQL checkout consignments, `src/store/useDeliveryQuote.js`).
3. "Continue to secure payment" calls `/api/checkout` (`server/checkout.js`, server-side only):
   - saves the billing address;
   - creates the BigCommerce order (status *Incomplete*; it is reused if the shopper tries again);
   - returns the order total and the **Moneris Hosted Tokenization** card form for `MONERIS_PROFILE_ID`.
4. Card number, expiry and CVV are typed into Moneris's own iframe on the page. **Pay CAD $xx.xx** asks
   that iframe for a temporary token (`postMessage('tokenize')`). Card data never reaches this site.
5. The page sends only the token to `/api/checkout` (`pay`). The server then:
   - re-checks the customer, the bag, the order status and that the total is unchanged;
   - writes an `[Moneris] attempt …` line to the order's staff notes, then sends exactly one
     `res_purchase_cc` for the order's own total;
   - on an uncertain answer (timeout), sends one Moneris **Status Check** instead of charging again;
   - on approval, checks the order id and amount, sets the order to *Awaiting Fulfillment* with the
     Moneris reference, confirms it is recorded, and deletes the cart.

A declined card can be retried (each attempt gets its own Moneris order id). A paid order is never
charged again. If the result stays unknown, the order is blocked from further charges and the shopper is
asked to call. Staff check the `LTF-…` order id in the Merchant Resource Center, then edit the
`[Moneris] UNKNOWN` line in the staff notes. If a payment is approved but the order can't be recorded,
the shopper sees the payment reference.

**One-time setup**

- **BigCommerce:** create a store-level API account with **Checkouts: modify**, **Orders: modify** and
  **Carts: modify**, and set its access token as `BIGCOMMERCE_ACCESS_TOKEN`.
- **BigCommerce:** shipping methods must be set up for the delivery zones under
  Settings › Shipping. Without them, every address shows "we don't deliver here".
Payments are **live (Moneris production) only**: every approved card is really charged.

- **Moneris:** in the production Merchant Resource Center (https://www3.moneris.com/mpg), go to
  Admin › Hosted Tokenization › Create Profile. Copy the **Profile ID**, and use **the same store's**
  store ID and API token (a token from one store's profile can't be charged by another store). The
  source domain must be exactly the site's origin with **no trailing slash** (e.g.
  `https://letstalkflowers.ca`). Otherwise every card returns code 942.
- **Moneris:** ask Moneris to enable **Status Check** for the store. Without it, a timed-out payment is
  marked unknown for a manual check.

### 3.6 Customer Accounts

Customer account functionality is integrated with BigCommerce.

- Customer registration
- Customer sign-in
- Customer session management
- Customer order history

### 3.7 Wishlist

Wishlist functionality supports both guest and registered customers.

- Guest wishlist information is stored in the browser.
- Signed-in customer wishlist information is managed through BigCommerce.
- Guest wishlist items are merged into the customer account during sign-in.

### 3.8 Product Search and Filtering

Product discovery is connected to BigCommerce search.

- Product search
- Product sorting
- Price filtering
- Product listings

### 3.9 Newsletter

Newsletter subscriptions are connected to BigCommerce, then synced to Omnisend for the Welcome email.

- Homepage newsletter subscription
- Footer newsletter subscription
- After BigCommerce accepts a signup, the server (`server/graphqlProxy.js` → `server/omnisend.js`) creates or updates the contact in Omnisend as an email subscriber, tagged `source: website-newsletter`, with the consent recorded. Only signups sent by the newsletter forms (which mark the visitor's consent) are synced, and a failed sync never blocks the signup. Requires `OMNISEND_API_KEY`.

---

## 4. Frontend Project Structure

```text
lets-talk-flowers/
│
├── api/
│   └── graphql.js
│
├── server/
│   └── graphqlProxy.js
│
├── public/
│
├── src/
│   │
│   ├── api/
│   │   ├── bigcommerce.js
│   │   └── catalog.js
│   │
│   ├── assets/
│   │   └── images/
│   │
│   ├── components/
│   │
│   ├── data/
│   │   ├── navigation.js
│   │   ├── site.js
│   │   ├── heroSlides.js
│   │   └── media.js
│   │
│   ├── pages/
│   │
│   ├── store/
│   │   └── StoreContext.jsx
│   │
│   ├── styles/
│   │
│   └── theme/
│       └── themeConfig.js
│
├── .env.local
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
├── vercel.json
└── README.md
```

---

## 5. Folder and File Responsibilities

### API Layer

| File | Responsibility |
|---|---|
| `src/api/bigcommerce.js` | BigCommerce GraphQL queries and mutations |
| `src/api/catalog.js` | Product catalog and category logic |
| `api/graphql.js` | Production GraphQL API endpoint |
| `server/graphqlProxy.js` | Server-side GraphQL proxy |

### Assets

| Location | Responsibility |
|---|---|
| `src/assets/images/` | Original website images and WebP images |
| `src/data/media.js` | Image asset mapping |

### Data Configuration

| File | Responsibility |
|---|---|
| `src/data/navigation.js` | Navigation, mega menus, footer links, delivery cities |
| `src/data/site.js` | Store contact details, address, phone, email, and hours |
| `src/data/heroSlides.js` | Homepage hero carousel content |
| `src/theme/themeConfig.js` | Seasonal homepage theme configuration |

### State Management

**src/store/StoreContext.jsx**

Manages shared application state:

- Cart
- Customer information
- Wishlist
- Toast notifications
- UI animations

### Pages and Components

| Folder | Responsibility |
|---|---|
| `src/pages/` | Website pages and page-level functionality |
| `src/components/` | Reusable React components |
| `src/styles/` | Website styling and responsive layouts |

---

## 6. Website Sections

| Section | Functionality |
|---|---|
| Homepage | Hero carousel, featured products, categories, and collections |
| Shop | Product browsing and listings |
| Categories | Category-based product browsing |
| Occasions | Occasion-based flower collections |
| Product Details | Product images, descriptions, prices, and options |
| Shopping Cart | Add, update, and remove products |
| Checkout | On-site checkout with BigCommerce orders and Moneris payment |
| Wishlist | Saved products |
| Customer Account | Registration, sign-in, and order history |
| Gift Cards | Gift card information |
| Event Quotes | Event-related quote requests |
| Contact | Store contact information |
| Policies | Store policy information |

---

## 7. BigCommerce Data Management

| Data | Source |
|---|---|
| Products | BigCommerce Products |
| Prices | BigCommerce Products |
| Product Images | BigCommerce Products |
| Product Options | BigCommerce Product Options |
| Inventory | BigCommerce Inventory |
| Categories | BigCommerce Product Categories |
| Category Images | BigCommerce Category Images |
| Shopping Cart | BigCommerce Cart |
| Customer Accounts | BigCommerce Customers |
| Order History | BigCommerce Orders |
| Newsletter Subscribers | BigCommerce Newsletter |

---

## 8. Additional Functionality

| Feature | Implementation |
|---|---|
| Seasonal Homepage | Theme configuration |
| Christmas Experience | BigCommerce categories and seasonal theme |
| Delivery City Selection | Browser storage |
| Event Quote Requests | Email application |
| Contact Requests | Email application |

---

## 9. Local Development

### Prerequisites

- Node.js
- npm
- Git

### Install Dependencies

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the project root.

```env
BIGCOMMERCE_STORE_HASH=your_store_hash
BIGCOMMERCE_CHANNEL_ID=your_channel_id
BIGCOMMERCE_STOREFRONT_TOKEN=your_storefront_token

# Checkout (server-side only — never prefix with VITE_)
BIGCOMMERCE_ACCESS_TOKEN=store_api_account_token   # Checkouts, Orders, Carts: modify
MONERIS_STORE_ID=your_moneris_store_id
MONERIS_API_TOKEN=your_moneris_api_token
MONERIS_PROFILE_ID=your_hosted_tokenization_profile_id  # production (www3.moneris.com) profile

# Newsletter → Omnisend sync (server-side only — never prefix with VITE_)
OMNISEND_API_KEY=your_omnisend_api_key   # Omnisend: Store settings → API keys (Contacts: write)
```

Set the same variables in the Vercel project's Environment Variables.

### Run Development Server

```bash
npm run dev
```

Open:

http://localhost:5173

### Production Build

```bash
npm run build
```

---

## 10. Project Information

| Item | Details |
|---|---|
| Project Name | Let's Talk Flowers |
| Project Type | Online Flower Shopping Website |
| Frontend | React + Vite |
| Programming Language | JavaScript |
| Styling | CSS |
| E-commerce Platform | BigCommerce |
| API Integration | Storefront GraphQL API |
| Hosting | Vercel |
| Target Location | Toronto & Greater Toronto Area (GTA) |

---

**Let's Talk Flowers**  
Toronto, Ontario, Canada
