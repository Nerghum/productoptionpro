import type { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  BlockStack,
  Box,
  Button,
  Card,
  InlineStack,
  Layout,
  Page,
  Text,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { getDashboardData } from "../models/product-options.server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  return getDashboardData(session.shop);
};

export default function Index() {
  const { stats, presets, templates } = useLoaderData<typeof loader>();
  const hasTemplates = templates.length > 0;
  const activeProducts = templates.reduce(
    (sum, template) => sum + template.metrics.activeProducts,
    0,
  );
  const pricedRules = templates.reduce(
    (sum, template) => sum + template.pricedChoiceCount,
    0,
  );

  return (
    <Page>
      <TitleBar title="ProductOption Pro" />
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <div
                style={{
                  background:
                    "linear-gradient(135deg, #111827 0%, #1d4ed8 55%, #f97316 100%)",
                  borderRadius: "18px",
                  padding: "1.5rem",
                  color: "#ffffff",
                }}
              >
                <BlockStack gap="500">
                  <BlockStack gap="300">
                    <div
                      style={{
                        display: "inline-flex",
                        width: "fit-content",
                        borderRadius: "999px",
                        background: "rgba(255,255,255,0.16)",
                        padding: "0.35rem 0.7rem",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        letterSpacing: "0.04em",
                        textTransform: "uppercase",
                      }}
                    >
                      Embedded Shopify admin
                    </div>
                    <Text as="h1" variant="heading2xl">
                      Turn Shopify product pages into guided configuration flows
                    </Text>
                    <p
                      style={{
                        margin: 0,
                        maxWidth: "66ch",
                        lineHeight: 1.65,
                        color: "rgba(255,255,255,0.88)",
                      }}
                    >
                      ProductOption Pro extends the default Shopify
                      product form with reusable templates, custom input
                      collection, conditional rules, dynamic pricing, design
                      presets, and assignment logic across products,
                      collections, and product templates.
                    </p>
                  </BlockStack>

                  <InlineStack gap="300">
                    <Button url="/app/templates" variant="primary">
                      Open template library
                    </Button>
                    <Button url="/app/preview">Launch live preview</Button>
                  </InlineStack>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: "0.9rem",
                    }}
                  >
                    <StatTile
                      label="Reusable templates"
                      value={String(stats.templateCount)}
                      helper={
                        hasTemplates
                          ? "Configured option sets ready for storefront use"
                          : "Create your first production template"
                      }
                    />
                    <StatTile
                      label="Configurable fields"
                      value={String(stats.fieldCount)}
                      helper="Text, upload, choice, date, color, number"
                    />
                    <StatTile
                      label="Live logic rules"
                      value={String(stats.logicRuleCount)}
                      helper="Visibility and dependency handling"
                    />
                    <StatTile
                      label="Assigned products"
                      value={String(activeProducts)}
                      helper="Coverage across product groups"
                    />
                  </div>
                </BlockStack>
              </div>
            </Card>
          </Layout.Section>
        </Layout>

        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between" blockAlign="center">
                  <Text as="h2" variant="headingLg">
                    Merchant value areas
                  </Text>
                  <Button url="/app/design">Design studio</Button>
                </InlineStack>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "0.9rem",
                  }}
                >
                  <FeaturePanel
                    title="Form Builder"
                    body="Create field groups with text, textarea, number, dropdown, radio, checkbox, toggle, date, color, file, and image inputs."
                  />
                  <FeaturePanel
                    title="Logic Engine"
                    body={`${stats.logicRuleCount} visibility rules and ${pricedRules} price adjustments are modeled in the current template library.`}
                  />
                  <FeaturePanel
                    title="Template Assignment"
                    body={`${stats.assignmentCount} assignment rules show how one option set can serve products, collections, types, and product page templates.`}
                  />
                  <FeaturePanel
                    title="Design Control"
                    body={
                      presets.length > 0
                        ? `${presets.length} preset themes are available for storefront styling without theme code edits.`
                        : "No presets created yet. Templates can still run with default styling until a preset is added."
                    }
                  />
                </div>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between" blockAlign="center">
                  <Text as="h2" variant="headingLg">
                    Template coverage
                  </Text>
                  <Button url="/app/templates">See all templates</Button>
                </InlineStack>
                <div
                  style={{
                    display: "grid",
                    gap: "1rem",
                  }}
                >
                  {hasTemplates ? (
                    templates.map((template) => (
                      <Box
                        key={template.id}
                        padding="400"
                        borderWidth="025"
                        borderColor="border"
                        borderRadius="300"
                      >
                        <BlockStack gap="300">
                          <InlineStack align="space-between" blockAlign="center">
                            <BlockStack gap="100">
                              <Text as="h3" variant="headingMd">
                                {template.name}
                              </Text>
                              <p
                                style={{
                                  margin: 0,
                                  color: "var(--p-color-text-secondary)",
                                }}
                              >
                                {template.summary}
                              </p>
                            </BlockStack>
                            <Button url={`/app/templates/${template.slug}`}>
                              Open builder
                            </Button>
                          </InlineStack>

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fit, minmax(150px, 1fr))",
                              gap: "0.75rem",
                            }}
                          >
                            <MetricBox
                              label="Fields"
                              value={String(template.fields.length)}
                            />
                            <MetricBox
                              label="Logic"
                              value={String(template.logicRuleCount)}
                            />
                            <MetricBox
                              label="Pricing"
                              value={String(template.pricedChoiceCount)}
                            />
                            <MetricBox
                              label="Products"
                              value={String(template.metrics.activeProducts)}
                            />
                          </div>
                        </BlockStack>
                      </Box>
                    ))
                  ) : (
                    <Box
                      padding="400"
                      borderWidth="025"
                      borderColor="border"
                      borderRadius="300"
                    >
                      <BlockStack gap="300">
                        <Text as="h3" variant="headingMd">
                          No templates created yet
                        </Text>
                        <p
                          style={{
                            margin: 0,
                            color: "var(--p-color-text-secondary)",
                          }}
                        >
                          Production mode no longer auto-loads showcase data.
                          Create your first template to start assigning product
                          options.
                        </p>
                        <div>
                          <Button url="/app/templates" variant="primary">
                            Create template
                          </Button>
                        </div>
                      </BlockStack>
                    </Box>
                  )}
                </div>
              </BlockStack>
            </Card>
          </Layout.Section>
          <Layout.Section variant="oneThird">
            <BlockStack gap="500">
              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Why this app fits recurring revenue
                  </Text>
                  <NoteLine text="Merchants reuse templates instead of rebuilding forms product by product." />
                  <NoteLine text="Conditional logic reduces invalid orders and manual clarification work." />
                  <NoteLine text="Design presets make the app sticky for multiple product lines and brands." />
                  <NoteLine text="Input collection covers personalized, print, industrial, gifting, and B2B products." />
                </BlockStack>
              </Card>
              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Build status
                  </Text>
                  <MetricBox label="Remix app shell" value="Ready" />
                  <MetricBox label="Admin pages" value="Live" />
                  <MetricBox label="Builder UX" value="Structured" />
                  <MetricBox label="Billing + onboarding" value="Live" />
                  <MetricBox label="Storefront preview" value="Interactive" />
                </BlockStack>
              </Card>
            </BlockStack>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}

function StatTile({
  label,
  value,
  helper,
}: {
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <div
      style={{
        borderRadius: "16px",
        background: "rgba(255,255,255,0.14)",
        padding: "1rem",
        backdropFilter: "blur(14px)",
      }}
    >
      <div style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.78)" }}>
        {label}
      </div>
      <div style={{ fontSize: "1.85rem", fontWeight: 700, lineHeight: 1.1 }}>
        {value}
      </div>
      <div style={{ fontSize: "0.88rem", color: "rgba(255,255,255,0.84)" }}>
        {helper}
      </div>
    </div>
  );
}

function FeaturePanel({ title, body }: { title: string; body: string }) {
  return (
    <div
      style={{
        border: "1px solid var(--p-color-border-secondary)",
        borderRadius: "18px",
        padding: "1rem",
        background: "var(--p-color-bg-surface-secondary)",
      }}
    >
      <div style={{ fontSize: "1rem", fontWeight: 700, color: "#172033" }}>
        {title}
      </div>
      <p
        style={{ margin: "0.5rem 0 0", color: "var(--p-color-text-secondary)" }}
      >
        {body}
      </p>
    </div>
  );
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        borderRadius: "16px",
        border: "1px solid var(--p-color-border-secondary)",
        padding: "0.9rem 1rem",
        background: "#ffffff",
      }}
    >
      <div
        style={{ fontSize: "0.82rem", color: "var(--p-color-text-secondary)" }}
      >
        {label}
      </div>
      <div style={{ fontSize: "1.25rem", fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function NoteLine({ text }: { text: string }) {
  return (
    <div
      style={{
        padding: "0.85rem 0.95rem",
        borderRadius: "14px",
        background: "var(--p-color-bg-surface-secondary)",
      }}
    >
      <p style={{ margin: 0, color: "var(--p-color-text-secondary)" }}>
        {text}
      </p>
    </div>
  );
}
