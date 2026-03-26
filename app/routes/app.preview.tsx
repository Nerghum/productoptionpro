import type { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { BlockStack, Button, Card, Layout, Page, Text } from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { StorefrontPreview } from "../components/StorefrontPreview";
import { getPresets, getTemplates } from "../models/product-options.server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  return {
    presets: await getPresets(session.shop),
    templates: await getTemplates(session.shop),
  };
};

export default function PreviewPage() {
  const { presets, templates } = useLoaderData<typeof loader>();
  const hasTemplates = templates.length > 0;

  return (
    <Page>
      <TitleBar title="Live Storefront Preview" />
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="300">
                <Text as="h1" variant="headingLg">
                  See the storefront form react in real time
                </Text>
                <p
                  style={{ margin: 0, color: "var(--p-color-text-secondary)" }}
                >
                  This preview renders the same template data used across the
                  admin pages. As shoppers make selections, the form reveals
                  dependent inputs, applies validation rules, and updates price
                  adjustments immediately.
                </p>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        {hasTemplates ? (
          <StorefrontPreview templates={templates} presets={presets} />
        ) : (
          <Layout>
            <Layout.Section>
              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    No preview content yet
                  </Text>
                  <Text as="p" variant="bodyMd" tone="subdued">
                    Create a template before using live preview. Design presets
                    are optional and the preview will fall back to default
                    styling until you add one.
                  </Text>
                  <div>
                    <Button url="/app/templates" variant="primary">
                      Create template
                    </Button>
                  </div>
                </BlockStack>
              </Card>
            </Layout.Section>
          </Layout>
        )}
      </BlockStack>
    </Page>
  );
}
