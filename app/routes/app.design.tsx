import { type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { Form, useLoaderData } from "@remix-run/react";
import type { CSSProperties, ReactNode } from "react";
import {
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
import { createPreset, getPresets, updatePreset } from "../models/product-options.server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  return {
    presets: await getPresets(session.shop),
  };
};

function readNumber(formData: FormData, key: string, fallback: number) {
  const value = Number(formData.get(key) ?? fallback);
  return Number.isFinite(value) ? value : fallback;
}

function readString(formData: FormData, key: string, fallback = "") {
  return String(formData.get(key) ?? fallback).trim();
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  const actionType = String(formData.get("_action") ?? "");

  if (actionType === "create_preset") {
    await createPreset(session.shop);
    return null;
  }

  if (actionType === "update_preset") {
    await updatePreset(session.shop, String(formData.get("presetId")), {
      description: readString(formData, "description"),
      labelPosition:
        readString(formData, "labelPosition", "above") === "inline"
          ? "inline"
          : "above",
      layout:
        readString(formData, "layout", "stacked") === "split"
          ? "split"
          : readString(formData, "layout", "stacked") === "compact"
            ? "compact"
            : "stacked",
      mood: readString(formData, "mood"),
      name: readString(formData, "name"),
      radius: readNumber(formData, "radius", 20),
      swatchShape:
        readString(formData, "swatchShape", "circle") === "rounded-square"
          ? "rounded-square"
          : "circle",
      tokens: {
        accent: readString(formData, "accent", "#1457ff"),
        background: readString(formData, "background", "#f5f7fb"),
        border: readString(formData, "border", "#d9e1f2"),
        borderStyle:
          readString(formData, "borderStyle", "solid") === "dashed"
            ? "dashed"
            : readString(formData, "borderStyle", "solid") === "double"
              ? "double"
              : "solid",
        borderWidth: readNumber(formData, "borderWidth", 1),
        buttonBackground: readString(formData, "buttonBackground", "#172033"),
        buttonStyle:
          readString(formData, "buttonStyle", "solid") === "outline"
            ? "outline"
            : readString(formData, "buttonStyle", "solid") === "soft"
              ? "soft"
              : "solid",
        buttonText: readString(formData, "buttonText", "#ffffff"),
        checkboxStyle:
          readString(formData, "checkboxStyle", "classic") === "card"
            ? "card"
            : "classic",
        fieldBackground: readString(formData, "fieldBackground", "#ffffff"),
        fieldGap: readNumber(formData, "fieldGap", 16),
        fontFamily: readString(
          formData,
          "fontFamily",
          "Inter, ui-sans-serif, system-ui, sans-serif",
        ),
        fontSize: readNumber(formData, "fontSize", 15),
        inputHeight: readNumber(formData, "inputHeight", 48),
        sectionPadding: readNumber(formData, "sectionPadding", 20),
        subtleText: readString(formData, "subtleText", "#5b6780"),
        surface: readString(formData, "surface", "#ffffff"),
        text: readString(formData, "text", "#172033"),
      },
    });
  }

  return null;
};

export default function DesignStudioPage() {
  const { presets } = useLoaderData<typeof loader>();
  const hasPresets = presets.length > 0;

  return (
    <Page>
      <TitleBar title="Design Studio" />
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h1" variant="headingLg">
                  Frontend styling presets for different product lines
                </Text>
                <p
                  style={{ margin: 0, color: "var(--p-color-text-secondary)" }}
                >
                  Merchants can match the storefront configuration form to a
                  brand system without touching theme code. Presets now cover
                  typography, font sizing, input height, field spacing, section
                  padding, border treatment, button style, checkbox treatment,
                  label placement, and swatch appearance.
                </p>
                <InlineStack gap="300">
                  <Form method="post">
                    <input type="hidden" name="_action" value="create_preset" />
                    <Button submit variant="primary">
                      Create preset
                    </Button>
                  </Form>
                  <Button url="/app/preview">Preview themes live</Button>
                  <Button url="/app/templates">Open templates</Button>
                </InlineStack>
              </BlockStack>
            </Card>
          </Layout.Section>
          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Merchant controls covered
                </Text>
                <List>
                  <List.Item>Label position and field grouping</List.Item>
                  <List.Item>Background, border, radius, and text color</List.Item>
                  <List.Item>Typography, input height, and spacing scale</List.Item>
                  <List.Item>Button treatment, checkbox style, and swatches</List.Item>
                  <List.Item>
                    Compact or spacious mobile-friendly layout
                  </List.Item>
                </List>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        <Layout>
          <Layout.Section>
            <BlockStack gap="400">
              {hasPresets ? (
                presets.map((preset) => (
                  <Card key={preset.id}>
                  <div
                    style={{
                      display: "grid",
                      gap: "1.25rem",
                      gridTemplateColumns:
                        "minmax(260px, 320px) minmax(0, 1fr)",
                    }}
                  >
                    <div
                        style={{
                          borderRadius: "20px",
                          padding: "1rem",
                          background: preset.tokens.background,
                          border: `${preset.tokens.borderWidth}px ${preset.tokens.borderStyle} ${preset.tokens.border}`,
                          fontFamily: preset.tokens.fontFamily,
                          fontSize: `${preset.tokens.fontSize}px`,
                        }}
                      >
                      <div
                        style={{
                          borderRadius: `${preset.tokens.radius}px`,
                          background: preset.tokens.surface,
                          border: `${preset.tokens.borderWidth}px ${preset.tokens.borderStyle} ${preset.tokens.border}`,
                          padding: `${preset.tokens.sectionPadding}px`,
                          display: "grid",
                          gap: `${preset.tokens.fieldGap}px`,
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 700,
                            color: preset.tokens.text,
                          }}
                        >
                          {preset.previewLabel}
                        </div>
                        <div
                          style={{
                            width: "100%",
                            height: `${preset.tokens.inputHeight}px`,
                            borderRadius: `${preset.tokens.radius}px`,
                            border: `${preset.tokens.borderWidth}px ${preset.tokens.borderStyle} ${preset.tokens.border}`,
                            background: preset.tokens.fieldBackground,
                          }}
                        />
                        <div
                          style={{
                            width: "100%",
                            height: `${preset.tokens.inputHeight}px`,
                            borderRadius: `${preset.tokens.radius}px`,
                            border: `${preset.tokens.borderWidth}px ${preset.tokens.borderStyle} ${preset.tokens.border}`,
                            background: preset.tokens.fieldBackground,
                          }}
                        />
                        <div
                          style={{
                            width: "140px",
                            height: `${preset.tokens.inputHeight}px`,
                            borderRadius:
                              preset.tokens.buttonStyle === "solid"
                                ? `${preset.tokens.radius}px`
                                : "999px",
                            background:
                              preset.tokens.buttonStyle === "outline"
                                ? "transparent"
                                : preset.tokens.buttonStyle === "soft"
                                  ? `${preset.tokens.buttonBackground}1a`
                                  : preset.tokens.buttonBackground,
                            border:
                              preset.tokens.buttonStyle === "outline"
                                ? `${preset.tokens.borderWidth}px solid ${preset.tokens.buttonBackground}`
                                : "none",
                          }}
                        />
                      </div>
                    </div>

                    <BlockStack gap="300">
                      <Form method="post">
                        <input type="hidden" name="_action" value="update_preset" />
                        <input type="hidden" name="presetId" value={preset.id} />
                        <div
                          style={{
                            display: "grid",
                            gap: "0.9rem",
                          }}
                        >
                          <label>
                            <div className="sr-only">Preset name</div>
                            <input
                              name="name"
                              defaultValue={preset.name}
                              style={inputStyle}
                            />
                          </label>
                          <textarea
                            name="description"
                            defaultValue={preset.description}
                            rows={3}
                            style={textareaStyle}
                          />
                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fit, minmax(150px, 1fr))",
                              gap: "0.8rem",
                            }}
                          >
                            <Token label="Mood">
                              <input
                                name="mood"
                                defaultValue={preset.mood}
                                style={inputStyle}
                              />
                            </Token>
                            <Token label="Layout">
                              <select
                                name="layout"
                                defaultValue={preset.layout}
                                style={inputStyle}
                              >
                                <option value="stacked">stacked</option>
                                <option value="split">split</option>
                                <option value="compact">compact</option>
                              </select>
                            </Token>
                            <Token label="Labels">
                              <select
                                name="labelPosition"
                                defaultValue={preset.labelPosition}
                                style={inputStyle}
                              >
                                <option value="above">above</option>
                                <option value="inline">inline</option>
                              </select>
                            </Token>
                            <Token label="Swatches">
                              <select
                                name="swatchShape"
                                defaultValue={preset.tokens.swatchShape}
                                style={inputStyle}
                              >
                                <option value="circle">circle</option>
                                <option value="rounded-square">
                                  rounded-square
                                </option>
                              </select>
                            </Token>
                            <Token label="Button style">
                              <select
                                name="buttonStyle"
                                defaultValue={preset.tokens.buttonStyle}
                                style={inputStyle}
                              >
                                <option value="solid">solid</option>
                                <option value="outline">outline</option>
                                <option value="soft">soft</option>
                              </select>
                            </Token>
                            <Token label="Checkbox style">
                              <select
                                name="checkboxStyle"
                                defaultValue={preset.tokens.checkboxStyle}
                                style={inputStyle}
                              >
                                <option value="classic">classic</option>
                                <option value="card">card</option>
                              </select>
                            </Token>
                          </div>

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fit, minmax(150px, 1fr))",
                              gap: "0.8rem",
                            }}
                          >
                            <ColorField
                              label="Background"
                              name="background"
                              value={preset.tokens.background}
                            />
                            <ColorField
                              label="Surface"
                              name="surface"
                              value={preset.tokens.surface}
                            />
                            <ColorField
                              label="Accent"
                              name="accent"
                              value={preset.tokens.accent}
                            />
                            <ColorField
                              label="Border"
                              name="border"
                              value={preset.tokens.border}
                            />
                            <ColorField
                              label="Text"
                              name="text"
                              value={preset.tokens.text}
                            />
                            <ColorField
                              label="Subtle text"
                              name="subtleText"
                              value={preset.tokens.subtleText}
                            />
                            <ColorField
                              label="Field background"
                              name="fieldBackground"
                              value={preset.tokens.fieldBackground}
                            />
                            <ColorField
                              label="Button background"
                              name="buttonBackground"
                              value={preset.tokens.buttonBackground}
                            />
                            <ColorField
                              label="Button text"
                              name="buttonText"
                              value={preset.tokens.buttonText}
                            />
                            <Token label="Radius">
                              <input
                                type="number"
                                name="radius"
                                min="4"
                                max="40"
                                defaultValue={preset.tokens.radius}
                                style={inputStyle}
                              />
                            </Token>
                            <Token label="Font family">
                              <input
                                name="fontFamily"
                                defaultValue={preset.tokens.fontFamily}
                                style={inputStyle}
                              />
                            </Token>
                            <Token label="Font size">
                              <input
                                type="number"
                                name="fontSize"
                                min="12"
                                max="20"
                                defaultValue={preset.tokens.fontSize}
                                style={inputStyle}
                              />
                            </Token>
                            <Token label="Input height">
                              <input
                                type="number"
                                name="inputHeight"
                                min="36"
                                max="64"
                                defaultValue={preset.tokens.inputHeight}
                                style={inputStyle}
                              />
                            </Token>
                            <Token label="Field gap">
                              <input
                                type="number"
                                name="fieldGap"
                                min="8"
                                max="32"
                                defaultValue={preset.tokens.fieldGap}
                                style={inputStyle}
                              />
                            </Token>
                            <Token label="Section padding">
                              <input
                                type="number"
                                name="sectionPadding"
                                min="10"
                                max="36"
                                defaultValue={preset.tokens.sectionPadding}
                                style={inputStyle}
                              />
                            </Token>
                            <Token label="Border style">
                              <select
                                name="borderStyle"
                                defaultValue={preset.tokens.borderStyle}
                                style={inputStyle}
                              >
                                <option value="solid">solid</option>
                                <option value="dashed">dashed</option>
                                <option value="double">double</option>
                              </select>
                            </Token>
                            <Token label="Border width">
                              <input
                                type="number"
                                name="borderWidth"
                                min="1"
                                max="4"
                                defaultValue={preset.tokens.borderWidth}
                                style={inputStyle}
                              />
                            </Token>
                          </div>

                          <Button submit variant="primary">
                            Save preset
                          </Button>
                        </div>
                      </Form>
                    </BlockStack>
                  </div>
                  </Card>
                ))
              ) : (
                <Card>
                  <BlockStack gap="300">
                    <Text as="h2" variant="headingMd">
                      No design presets yet
                    </Text>
                    <Text as="p" variant="bodyMd" tone="subdued">
                      Production mode starts without showcase themes. Create a
                      preset when you want merchant-managed storefront styling.
                    </Text>
                    <div>
                      <Form method="post">
                        <input type="hidden" name="_action" value="create_preset" />
                        <Button submit variant="primary">
                          Create first preset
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

function Token({
  label,
  value,
  children,
}: {
  label: string;
  value?: string;
  children?: ReactNode;
}) {
  return (
    <div
      style={{
        borderRadius: "16px",
        border: "1px solid var(--p-color-border-secondary)",
        padding: "0.9rem 1rem",
      }}
    >
      <div
        style={{ fontSize: "0.82rem", color: "var(--p-color-text-secondary)" }}
      >
        {label}
      </div>
      <div style={{ fontWeight: 700 }}>{children ?? value}</div>
    </div>
  );
}

function ColorField({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value: string;
}) {
  return (
    <Token label={label}>
      <div style={{ display: "flex", gap: "0.55rem", alignItems: "center" }}>
        <input name={name} type="color" defaultValue={value} />
        <span
          style={{
            color: "var(--p-color-text-secondary)",
            fontSize: "0.82rem",
            fontWeight: 700,
          }}
        >
          {value.toUpperCase()}
        </span>
      </div>
    </Token>
  );
}

const inputStyle: CSSProperties = {
  width: "100%",
  border: "1px solid var(--p-color-border-secondary)",
  borderRadius: "12px",
  padding: "0.65rem 0.75rem",
  font: "inherit",
};

const textareaStyle: CSSProperties = {
  ...inputStyle,
  minHeight: "90px",
};
