import {
  redirect,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "@remix-run/node";
import { Form, useLoaderData } from "@remix-run/react";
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
import {
  BILLING_PLAN_NAMES,
  BILLING_TEST_MODE,
  SCALE_PLAN,
  STARTER_PLAN,
} from "../lib/billing";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { billing, session } = await authenticate.admin(request);
  const billingState = await billing.check({
    isTest: BILLING_TEST_MODE,
    plans: [...BILLING_PLAN_NAMES],
  });

  return {
    billingState,
    shop: session.shop,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { billing } = await authenticate.admin(request);
  const formData = await request.formData();
  const actionType = String(formData.get("_action") ?? "");

  if (actionType === "request_plan") {
    const planName = String(formData.get("plan") ?? STARTER_PLAN);
    const selectedPlan = BILLING_PLAN_NAMES.includes(planName as typeof BILLING_PLAN_NAMES[number])
      ? (planName as typeof BILLING_PLAN_NAMES[number])
      : STARTER_PLAN;

    return billing.request({
      isTest: BILLING_TEST_MODE,
      plan: selectedPlan,
      returnUrl: new URL("/app/billing", request.url).toString(),
    });
  }

  if (actionType === "cancel_plan") {
    const subscriptionId = String(formData.get("subscriptionId") ?? "");

    if (subscriptionId) {
      await billing.cancel({
        isTest: BILLING_TEST_MODE,
        prorate: false,
        subscriptionId,
      });
    }

    return redirect("/app/billing");
  }

  return null;
};

const PLAN_COPY: Record<typeof BILLING_PLAN_NAMES[number], {
  description: string;
  price: string;
  bullets: string[];
}> = {
  [STARTER_PLAN]: {
    bullets: [
      "Template builder, storefront block, uploads, and live preview",
      "Perfect for small catalogs and made-to-order shops",
      "Monthly recurring plan with merchant self-serve approval",
    ],
    description: "Launch with core configuration, conditional logic, and branded forms.",
    price: "$19 / month",
  },
  [SCALE_PLAN]: {
    bullets: [
      "Everything in Starter plus advanced rollout support",
      "Recommended for high-volume print, signage, and B2B stores",
      "Pairs well with Shopify Plus cart transform deployments",
    ],
    description: "For merchants scaling reusable templates across larger catalogs.",
    price: "$79 / month",
  },
};

export default function BillingPage() {
  const { billingState, shop } = useLoaderData<typeof loader>();
  const activeSubscription = billingState.appSubscriptions[0] ?? null;

  return (
    <Page>
      <TitleBar title="Billing" />
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="300">
                <InlineStack align="space-between" blockAlign="center">
                  <div>
                    <Text as="h1" variant="headingLg">
                      Subscription and plan controls
                    </Text>
                    <Text as="p" variant="bodyMd" tone="subdued">
                      Manage recurring pricing for {shop}. Test mode is{" "}
                      {BILLING_TEST_MODE ? "enabled" : "disabled"} in this environment.
                    </Text>
                  </div>
                  {billingState.hasActivePayment ? (
                    <Badge tone="success">Active plan</Badge>
                  ) : (
                    <Badge tone="attention">No active plan</Badge>
                  )}
                </InlineStack>

                {activeSubscription ? (
                  <Card>
                    <BlockStack gap="200">
                      <Text as="h2" variant="headingMd">
                        Current subscription
                      </Text>
                      <Text as="p" variant="bodyMd">
                        {activeSubscription.name}
                      </Text>
                      <Form method="post">
                        <input type="hidden" name="_action" value="cancel_plan" />
                        <input
                          type="hidden"
                          name="subscriptionId"
                          value={activeSubscription.id}
                        />
                        <Button submit tone="critical">
                          Cancel current plan
                        </Button>
                      </Form>
                    </BlockStack>
                  </Card>
                ) : null}
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        <Layout>
          {BILLING_PLAN_NAMES.map((planName) => (
            <Layout.Section key={planName} variant="oneHalf">
              <Card>
                <BlockStack gap="300">
                  <InlineStack align="space-between" blockAlign="start">
                    <div>
                      <Text as="h2" variant="headingMd">
                        {planName}
                      </Text>
                      <Text as="p" variant="bodyMd" tone="subdued">
                        {PLAN_COPY[planName].description}
                      </Text>
                    </div>
                    <Badge tone={planName === SCALE_PLAN ? "info" : undefined}>
                      {PLAN_COPY[planName].price}
                    </Badge>
                  </InlineStack>

                  <BlockStack gap="200">
                    {PLAN_COPY[planName].bullets.map((line) => (
                      <Text key={line} as="p" variant="bodySm">
                        {line}
                      </Text>
                    ))}
                  </BlockStack>

                  <Form method="post">
                    <input type="hidden" name="_action" value="request_plan" />
                    <input type="hidden" name="plan" value={planName} />
                    <Button submit variant="primary">
                      Choose {planName}
                    </Button>
                  </Form>
                </BlockStack>
              </Card>
            </Layout.Section>
          ))}
        </Layout>
      </BlockStack>
    </Page>
  );
}
