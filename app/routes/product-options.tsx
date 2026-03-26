import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { getPresets, resolveTemplateForStorefront } from "../models/product-options.server";
import { authenticate } from "../shopify.server";

function parseCollections(value: string | null) {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const context = await authenticate.public.appProxy(request);
  const url = new URL(request.url);
  const shopDomain = context.session?.shop ?? url.searchParams.get("shop");

  if (!shopDomain) {
    return json({ preset: null, template: null });
  }

  const match = await resolveTemplateForStorefront(shopDomain, {
    collections: parseCollections(url.searchParams.get("collections")),
    productHandle: url.searchParams.get("productHandle"),
    productId: url.searchParams.get("productId"),
    productType: url.searchParams.get("productType"),
    templateSuffix: url.searchParams.get("templateSuffix"),
  });

  const presets = match?.preset ? [] : await getPresets(shopDomain);

  return json({
    preset: match?.preset ?? presets[0] ?? null,
    template: match?.template ?? null,
  });
};
