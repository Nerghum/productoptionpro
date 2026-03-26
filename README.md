# ProductOption Pro

ProductOption Pro is a Shopify embedded app built with Remix, Polaris, Prisma, and a theme app extension. It turns Shopify product pages into configurable product forms with reusable templates, conditional logic, validation, estimated dynamic pricing, and custom customer input.

## What is working

- Embedded Remix admin with:
  - dashboard
  - template library
  - template builder
  - design studio
  - live storefront preview
- Persistent Prisma models for:
  - `DesignPreset`
  - `OptionTemplate`
  - `OptionSection`
  - `OptionField`
  - `TemplateAssignment`
- Database-backed builder CRUD for:
  - template basics
  - sections
  - fields
  - assignments
- Storefront delivery through an app proxy route:
  - `/apps/advanced-product-options`
- Storefront upload handling through an app proxy route:
  - `/apps/advanced-product-options/upload`
- Theme app extension block that:
  - fetches the saved template for the current product
  - renders saved fields on the product page
  - applies conditional visibility
  - validates visible inputs before add to cart
  - uploads file/image inputs to Shopify
  - syncs option values into cart line item properties

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Apply database migrations:

```bash
npx prisma migrate deploy
```

3. Optional: seed demo templates and presets into one shop:

```bash
SHOP_DOMAIN=your-store.myshopify.com npm run db:seed
```

4. Link the app to your Partner app:

```bash
shopify app config link
```

5. Start development:

```bash
shopify app dev
```

## Important config

- Admin auth callback is configured for `/auth/callback`
- App proxy is configured with:
  - `prefix = "apps"`
  - `subpath = "advanced-product-options"`
  - internal route `/product-options`
- Required scopes include:
  - `read_products`
  - `write_products`
  - `read_files`
  - `write_files`
  - `write_app_proxy`

## Notes

- The app no longer auto-creates demo templates or presets for empty shops. In production, merchants start with a clean state.
- If you want showcase data to auto-populate empty shops in a sandbox environment, set `APP_ENABLE_DEMO_DATA=true`.
- `shopify.app.toml` uses `https://example.com` as a placeholder application URL until the app is linked and your real app URL is managed by Shopify CLI.
- The storefront currently applies option pricing as an estimated live total and stores the configuration in line item properties; if you want true cart price transformation, the next layer would be a Shopify Functions-based pricing workflow.
