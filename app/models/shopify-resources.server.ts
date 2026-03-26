import type { AdminApiContext } from "@shopify/shopify-app-remix/server";

const RESOURCE_SUGGESTIONS_QUERY = `#graphql
  query ResourceSuggestions {
    shop {
      name
      primaryDomain {
        url
      }
    }
    products(first: 25, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        id
        title
        handle
        productType
      }
    }
    collections(first: 25, sortKey: UPDATED_AT, reverse: true) {
      nodes {
        id
        title
        handle
      }
    }
    productTypes(first: 50) {
      nodes
    }
  }
`;

type ResourceSuggestionsPayload = {
  collections: {
    nodes: Array<{
      handle: string;
      id: string;
      title: string;
    }>;
  };
  productTypes: {
    nodes: string[];
  };
  products: {
    nodes: Array<{
      handle: string;
      id: string;
      productType: string;
      title: string;
    }>;
  };
  shop: {
    name: string;
    primaryDomain: {
      url: string;
    } | null;
  } | null;
};

function uniqueStrings(values: string[]) {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean))).sort(
    (left, right) => left.localeCompare(right),
  );
}

export async function getShopifyResourceSuggestions(admin: AdminApiContext) {
  const response = await admin.graphql(RESOURCE_SUGGESTIONS_QUERY);
  const rawPayload = (await response.json()) as { data?: ResourceSuggestionsPayload };
  const data = rawPayload.data;

  if (!data || !data.products || !data.collections || !data.productTypes) {
    throw new Error("Unexpected resource suggestion payload.");
  }

  return {
    collections: data.collections.nodes.map((collection) => ({
      handle: collection.handle,
      id: collection.id,
      label: collection.title,
    })),
    productTypes: uniqueStrings(data.productTypes.nodes),
    products: data.products.nodes.map((product) => ({
      handle: product.handle,
      id: product.id,
      label: product.title,
      productType: product.productType,
    })),
    shop: {
      name: data.shop?.name ?? "Shopify store",
      url: data.shop?.primaryDomain?.url ?? "",
    },
    templates: uniqueStrings(
      data.products.nodes
        .map((product) => product.handle.split("-").slice(0, 2).join("-"))
        .filter(Boolean)
        .map((value) => `product.${value}`),
    ),
  };
}
