import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { Form, useLoaderData } from "@remix-run/react";
import {
  Badge,
  BlockStack,
  Button,
  Card,
  InlineStack,
  Layout,
  List,
  Page,
  Text,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { formatFieldType } from "../lib/product-options";
import { createTemplate, getTemplates } from "../models/product-options.server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const templates = await getTemplates(session.shop);

  const fieldTypes = Array.from(
    new Set(
      templates.flatMap((template) =>
        template.fields.map((field) => field.type),
      ),
    ),
  );

  return {
    templates,
    fieldTypes,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();

  if (formData.get("_action") === "create_template") {
    const handle = await createTemplate(session.shop);
    return redirect(`/app/templates/${handle}`);
  }

  return null;
};

export default function TemplatesPage() {
  const { templates, fieldTypes } = useLoaderData<typeof loader>();
  const hasTemplates = templates.length > 0;

  return (
    <Page>
      <TitleBar title="Template Library" />
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h1" variant="headingLg">
                  Reusable option templates for scalable storefront
                  customization
                </Text>
                <p
                  style={{ margin: 0, color: "var(--p-color-text-secondary)" }}
                >
                  Each template bundles fields, validation, conditional logic,
                  pricing behavior, and assignment rules. Merchants can apply
                  one template to a single hero product or an entire product
                  family without rebuilding the form each time.
                </p>
                <InlineStack gap="300">
                  <Form method="post">
                    <input type="hidden" name="_action" value="create_template" />
                    <Button submit variant="primary">
                      Create template
                    </Button>
                  </Form>
                  <Button url="/app/design">Design presets</Button>
                  <Button url="/app/preview">Preview storefront behavior</Button>
                </InlineStack>
              </BlockStack>
            </Card>
          </Layout.Section>
          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Supported input types
                </Text>
                <div
                  style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}
                >
                  {fieldTypes.length > 0 ? (
                    fieldTypes.map((fieldType) => (
                      <Badge key={fieldType}>{formatFieldType(fieldType)}</Badge>
                    ))
                  ) : (
                    <Text as="p" variant="bodySm" tone="subdued">
                      Input types appear here after you create your first
                      template.
                    </Text>
                  )}
                </div>
                <List>
                  <List.Item>
                    Field-level validation and required states
                  </List.Item>
                  <List.Item>Conditional dependencies between inputs</List.Item>
                  <List.Item>
                    Dynamic pricing based on choices or toggles
                  </List.Item>
                  <List.Item>
                    Assignments by product, collection, type, or template
                  </List.Item>
                </List>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        <Layout>
          <Layout.Section>
            <BlockStack gap="400">
              {hasTemplates ? (
                templates.map((template) => (
                  <Card key={template.id}>
                    <BlockStack gap="400">
                      <InlineStack align="space-between" blockAlign="start">
                        <BlockStack gap="200">
                          <InlineStack gap="200">
                            <Badge>{template.category}</Badge>
                            <Badge>{template.metrics.averageLift}</Badge>
                          </InlineStack>
                          <Text as="h2" variant="headingMd">
                            {template.name}
                          </Text>
                          <p
                            style={{
                              margin: 0,
                              color: "var(--p-color-text-secondary)",
                              maxWidth: "74ch",
                            }}
                          >
                            {template.summary}
                          </p>
                        </BlockStack>
                        <Button
                          url={`/app/templates/${template.slug}`}
                          variant="primary"
                        >
                          Edit builder
                        </Button>
                      </InlineStack>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(160px, 1fr))",
                          gap: "0.8rem",
                        }}
                      >
                        <MetricCard
                          label="Fields"
                          value={String(template.fields.length)}
                        />
                        <MetricCard
                          label="Logic rules"
                          value={String(template.logicRuleCount)}
                        />
                        <MetricCard
                          label="Price triggers"
                          value={String(template.pricedChoiceCount)}
                        />
                        <MetricCard
                          label="Assigned products"
                          value={String(template.metrics.activeProducts)}
                        />
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns:
                            "repeat(auto-fit, minmax(280px, 1fr))",
                          gap: "1rem",
                        }}
                      >
                        <Panel
                          title="Best-fit use case"
                          body={template.useCase}
                        />
                        <Panel
                          title="Top highlights"
                          body={template.featuredHighlights.join(" • ")}
                        />
                        <Panel
                          title="Assignment coverage"
                          body={template.assignments
                            .map(
                              (assignment) =>
                                `${assignment.label} (${assignment.coverageCount})`,
                            )
                            .join(" • ")}
                        />
                      </div>
                    </BlockStack>
                  </Card>
                ))
              ) : (
                <Card>
                  <BlockStack gap="300">
                    <Text as="h2" variant="headingMd">
                      No templates in this store yet
                    </Text>
                    <Text as="p" variant="bodyMd" tone="subdued">
                      Demo templates are no longer inserted automatically.
                      Create a template to define real product-option content
                      for this merchant.
                    </Text>
                    <div>
                      <Form method="post">
                        <input type="hidden" name="_action" value="create_template" />
                        <Button submit variant="primary">
                          Create first template
                        </Button>
                      </Form>
                    </div>
                  </BlockStack>
                </Card>
              )}
            </BlockStack>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        borderRadius: "16px",
        border: "1px solid var(--p-color-border-secondary)",
        padding: "0.95rem 1rem",
        background: "var(--p-color-bg-surface-secondary)",
      }}
    >
      <div
        style={{ fontSize: "0.82rem", color: "var(--p-color-text-secondary)" }}
      >
        {label}
      </div>
      <div style={{ fontSize: "1.4rem", fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function Panel({ title, body }: { title: string; body: string }) {
  return (
    <div
      style={{
        borderRadius: "16px",
        padding: "1rem",
        border: "1px solid var(--p-color-border-secondary)",
      }}
    >
      <div style={{ fontWeight: 700 }}>{title}</div>
      <p
        style={{
          margin: "0.45rem 0 0",
          color: "var(--p-color-text-secondary)",
        }}
      >
        {body}
      </p>
    </div>
  );
}
