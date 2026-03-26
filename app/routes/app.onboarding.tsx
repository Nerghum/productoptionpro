import type { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Badge,
  BlockStack,
  Button,
  Card,
  InlineStack,
  Layout,
  Page,
  Text,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { BILLING_PLAN_NAMES, BILLING_TEST_MODE } from "../lib/billing";
import { getDashboardData } from "../models/product-options.server";
import { getShopifyResourceSuggestions } from "../models/shopify-resources.server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, billing, session } = await authenticate.admin(request);
  const [dashboard, resources, billingState] = await Promise.all([
    getDashboardData(session.shop),
    getShopifyResourceSuggestions(admin).catch(() => ({
      collections: [],
      productTypes: [],
      products: [],
      shop: {
        name: session.shop,
        url: "",
      },
      templates: [],
    })),
    billing.check({
      isTest: BILLING_TEST_MODE,
      plans: [...BILLING_PLAN_NAMES],
    }),
  ]);

  return {
    billingState,
    dashboard,
    resources,
    shop: session.shop,
  };
};

function StatusRow({
  done,
  helper,
  label,
}: {
  done: boolean;
  helper: string;
  label: string;
}) {
  return (
    <div
      style={{
        border: "1px solid var(--p-color-border-secondary)",
        borderRadius: "16px",
        padding: "0.95rem 1rem",
      }}
    >
      <InlineStack align="space-between" blockAlign="start">
        <div>
          <Text as="h3" variant="headingSm">
            {label}
          </Text>
          <Text as="p" variant="bodySm" tone="subdued">
            {helper}
          </Text>
        </div>
        <Badge tone={done ? "success" : "attention"}>
          {done ? "Ready" : "Pending"}
        </Badge>
      </InlineStack>
    </div>
  );
}

export default function OnboardingPage() {
  const { billingState, dashboard, resources, shop } =
    useLoaderData<typeof loader>();

  const statusItems = [
    {
      done: dashboard.stats.templateCount > 0,
      helper: `${dashboard.stats.templateCount} template(s) are already in the library.`,
      label: "Template library",
    },
    {
      done: dashboard.presets.length > 0,
      helper: `${dashboard.presets.length} design preset(s) are ready for storefront styling.`,
      label: "Design presets",
    },
    {
      done: dashboard.stats.assignmentCount > 0,
      helper: `${dashboard.stats.assignmentCount} assignment rule(s) can match products, collections, and types.`,
      label: "Assignment targeting",
    },
    {
      done: resources.products.length > 0,
      helper: `${resources.products.length} recent Shopify product(s) are available for builder suggestions.`,
      label: "Shopify product sync",
    },
    {
      done: billingState.hasActivePayment,
      helper: billingState.hasActivePayment
        ? `An app subscription is active for ${shop}.`
        : "Choose a recurring plan before launch if you want paid distribution.",
      label: "Billing",
    },
    {
      done: true,
      helper:
        "Theme app extension, upload endpoint, and storefront app proxy are implemented in the repo.",
      label: "Storefront delivery",
    },
  ];

  return (
    <Page>
      <TitleBar title="Onboarding" />
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="300">
                <Text as="h1" variant="headingLg">
                  Merchant launch checklist
                </Text>
                <Text as="p" variant="bodyMd" tone="subdued">
                  Use this page to verify the app is ready for a store rollout. The
                  remaining manual work is mainly live-store installation, theme placement,
                  and optional Shopify Plus pricing activation.
                </Text>
                <InlineStack gap="300">
                  <Button url="/app/templates" variant="primary">
                    Open templates
                  </Button>
                  <Button url="/app/design">Open design studio</Button>
                  <Button url="/app/billing">Open billing</Button>
                </InlineStack>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="300">
                {statusItems.map((item) => (
                  <StatusRow
                    key={item.label}
                    done={item.done}
                    helper={item.helper}
                    label={item.label}
                  />
                ))}
              </BlockStack>
            </Card>
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <BlockStack gap="400">
              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Recent store data
                  </Text>
                  <Text as="p" variant="bodySm">
                    Products:{" "}
                    {resources.products.slice(0, 5).map((product) => product.handle).join(", ") ||
                      "None yet"}
                  </Text>
                  <Text as="p" variant="bodySm">
                    Collections:{" "}
                    {resources.collections
                      .slice(0, 5)
                      .map((collection) => collection.handle)
                      .join(", ") || "None yet"}
                  </Text>
                  <Text as="p" variant="bodySm">
                    Product types:{" "}
                    {resources.productTypes.slice(0, 5).join(", ") || "None yet"}
                  </Text>
                </BlockStack>
              </Card>

              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Important launch note
                  </Text>
                  <Text as="p" variant="bodySm" tone="subdued">
                    Real cart-price changes from the cart transform extension depend on
                    Shopify&apos;s line update support, which is available on Shopify Plus.
                    Non-Plus stores still get live estimated pricing and full line item
                    property capture.
                  </Text>
                </BlockStack>
              </Card>
            </BlockStack>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
