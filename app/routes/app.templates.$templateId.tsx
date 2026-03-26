import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { Form, useLoaderData } from "@remix-run/react";
import type { CSSProperties, ReactNode } from "react";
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
import type {
  FieldChoice,
  FieldCondition,
  FieldType,
  FormValue,
  PriceAdjustment,
  TemplateAssignment,
  ValidationRule,
} from "../lib/product-options";
import {
  countLogicRules,
  describeCondition,
  formatFieldType,
  formatPriceAdjustment,
  summarizeValidation,
} from "../lib/product-options";
import {
  createAssignment,
  createField,
  createSection,
  deleteAssignment,
  deleteField,
  deleteSection,
  deleteTemplate,
  getPresets,
  getTemplate,
  updateAssignment,
  updateField,
  updateSection,
  updateTemplateBasics,
} from "../models/product-options.server";
import { getShopifyResourceSuggestions } from "../models/shopify-resources.server";
import { authenticate } from "../shopify.server";

type AssignmentType = TemplateAssignment["type"];

const FIELD_TYPES: FieldType[] = [
  "text",
  "textarea",
  "number",
  "select",
  "radio",
  "checkbox",
  "toggle",
  "date",
  "color",
  "file",
  "image",
];

const ASSIGNMENT_TYPES: AssignmentType[] = [
  "product",
  "collection",
  "product_type",
  "template",
];

const CONDITION_OPERATORS: FieldCondition["operator"][] = [
  "equals",
  "notEquals",
  "includes",
  "truthy",
  "greaterThan",
];

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const currentHandle = params.templateId ?? "";
  const record = await getTemplate(session.shop, currentHandle);

  if (!record) {
    throw new Response("Template not found", { status: 404 });
  }

  return {
    builder: record.builder,
    currentHandle,
    logicRuleCount: countLogicRules(record.template),
    preset: record.preset,
    presets: await getPresets(session.shop),
    resourceSuggestions: await getShopifyResourceSuggestions(admin).catch(() => ({
      collections: [],
      productTypes: [],
      products: [],
      shop: {
        name: session.shop,
        url: "",
      },
      templates: [],
    })),
    template: record.template,
  };
};

function readString(formData: FormData, key: string, fallback = "") {
  return String(formData.get(key) ?? fallback).trim();
}

function readNumber(formData: FormData, key: string, fallback: number) {
  const value = Number(formData.get(key) ?? fallback);
  return Number.isFinite(value) ? value : fallback;
}

function parseFieldType(value: string): FieldType {
  return FIELD_TYPES.includes(value as FieldType) ? (value as FieldType) : "text";
}

function parseAssignmentType(value: string): AssignmentType {
  return ASSIGNMENT_TYPES.includes(value as AssignmentType)
    ? (value as AssignmentType)
    : "product";
}

function parseSectionLayout(value: string) {
  return value === "two-column" ? "two-column" : "single";
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function readOptionalNumber(formData: FormData, key: string) {
  const rawValue = String(formData.get(key) ?? "").trim();

  if (!rawValue) {
    return undefined;
  }

  const value = Number(rawValue);
  return Number.isFinite(value) ? value : undefined;
}

function readOptionalString(formData: FormData, key: string) {
  const value = String(formData.get(key) ?? "").trim();
  return value || undefined;
}

function readStringArray(formData: FormData, key: string) {
  return formData.getAll(key).map((value) => String(value ?? "").trim());
}

function parseConditionValue(rawValue: string) {
  if (rawValue === "true") {
    return true;
  }

  if (rawValue === "false") {
    return false;
  }

  if (rawValue !== "" && !Number.isNaN(Number(rawValue))) {
    return Number(rawValue);
  }

  return rawValue;
}

function parseConditions(
  formData: FormData,
  keyPrefix: string,
): FieldCondition[] {
  const fieldIds = readStringArray(formData, `${keyPrefix}FieldId`);
  const operators = readStringArray(formData, `${keyPrefix}Operator`);
  const values = readStringArray(formData, `${keyPrefix}Value`);
  const rowCount = Math.max(fieldIds.length, operators.length, values.length);
  const conditions: FieldCondition[] = [];

  for (let index = 0; index < rowCount; index += 1) {
    const fieldId = fieldIds[index] ?? "";
    const operator = operators[index] ?? "";
    const rawValue = values[index] ?? "";

    if (!fieldId || !CONDITION_OPERATORS.includes(operator as FieldCondition["operator"])) {
      continue;
    }

    conditions.push({
      fieldId,
      operator: operator as FieldCondition["operator"],
      value: operator === "truthy" ? undefined : parseConditionValue(rawValue),
    });
  }

  return conditions;
}

function parsePriceAdjustment(
  amountRaw: string | undefined,
  typeRaw: string | undefined,
  labelRaw: string | undefined,
): PriceAdjustment | undefined {
  if (!amountRaw) {
    return undefined;
  }

  const amount = Number(amountRaw);

  if (!Number.isFinite(amount)) {
    return undefined;
  }

  return {
    amount,
    label: labelRaw || undefined,
    type: typeRaw === "percentage" ? "percentage" : "fixed",
  };
}

function parseValidation(formData: FormData): ValidationRule | undefined {
  const allowedFileTypes = String(formData.get("validationAllowedFileTypes") ?? "")
    .split(",")
    .map((item) => item.trim().replace(/^\./, ""))
    .filter(Boolean);
  const validation: ValidationRule = {
    allowedFileTypes: allowedFileTypes.length ? allowedFileTypes : undefined,
    maxFiles: readOptionalNumber(formData, "validationMaxFiles"),
    maxLength: readOptionalNumber(formData, "validationMaxLength"),
    maxValue: readOptionalNumber(formData, "validationMaxValue"),
    minLength: readOptionalNumber(formData, "validationMinLength"),
    minValue: readOptionalNumber(formData, "validationMinValue"),
  };

  return Object.values(validation).some((value) => value !== undefined)
    ? validation
    : undefined;
}

function parseChoices(formData: FormData): FieldChoice[] {
  const ids = readStringArray(formData, "choiceId");
  const labels = readStringArray(formData, "choiceLabel");
  const values = readStringArray(formData, "choiceValue");
  const helpTexts = readStringArray(formData, "choiceHelpText");
  const colorHexes = readStringArray(formData, "choiceColorHex");
  const pricingTypes = readStringArray(formData, "choicePricingType");
  const pricingAmounts = readStringArray(formData, "choicePricingAmount");
  const pricingLabels = readStringArray(formData, "choicePricingLabel");
  const conditionFieldIds = readStringArray(formData, "choiceConditionFieldId");
  const conditionOperators = readStringArray(formData, "choiceConditionOperator");
  const conditionValues = readStringArray(formData, "choiceConditionValue");
  const rowCount = Math.max(
    ids.length,
    labels.length,
    values.length,
    helpTexts.length,
    pricingAmounts.length,
  );
  const choices: FieldChoice[] = [];

  for (let index = 0; index < rowCount; index += 1) {
    const label = labels[index] ?? "";
    const value = values[index] ?? "";

    if (!label || !value) {
      continue;
    }

    const operator = conditionOperators[index] ?? "";
    const conditionFieldId = conditionFieldIds[index] ?? "";
    const conditionValue = conditionValues[index] ?? "";
    const choiceCondition =
      conditionFieldId &&
      CONDITION_OPERATORS.includes(operator as FieldCondition["operator"])
        ? [
            {
              fieldId: conditionFieldId,
              operator: operator as FieldCondition["operator"],
              value:
                operator === "truthy"
                  ? undefined
                  : parseConditionValue(conditionValue),
            },
          ]
        : undefined;

    choices.push({
      colorHex: colorHexes[index] || undefined,
      conditions: choiceCondition,
      helpText: helpTexts[index] || undefined,
      id: ids[index] || slugify(label || value) || `choice-${index + 1}`,
      label,
      priceAdjustment: parsePriceAdjustment(
        pricingAmounts[index],
        pricingTypes[index],
        pricingLabels[index],
      ),
      value,
    });
  }

  return choices;
}

function parseDefaultValue(rawValue: string, type: FieldType): FormValue | undefined {
  const trimmed = rawValue.trim();

  if (!trimmed) {
    return undefined;
  }

  if (type === "toggle") {
    return trimmed === "true";
  }

  if (type === "number") {
    const numericValue = Number(trimmed);
    return Number.isFinite(numericValue) ? numericValue : undefined;
  }

  if (type === "checkbox" || type === "file" || type === "image") {
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed)
        ? parsed.map((item) => String(item))
        : undefined;
    } catch {
      return trimmed
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }

  return trimmed;
}

function ensureSectionBelongsToTemplate(
  sectionId: string,
  currentSections: Array<{ dbId: string }>,
) {
  if (!currentSections.some((section) => section.dbId === sectionId)) {
    throw new Response("Section not found on this template.", { status: 400 });
  }
}

function ensureFieldBelongsToTemplate(
  fieldId: string,
  currentFields: Array<{ dbId: string }>,
) {
  if (!currentFields.some((field) => field.dbId === fieldId)) {
    throw new Response("Field not found on this template.", { status: 400 });
  }
}

function ensureAssignmentBelongsToTemplate(
  assignmentId: string,
  currentAssignments: Array<{ dbId: string }>,
) {
  if (!currentAssignments.some((assignment) => assignment.dbId === assignmentId)) {
    throw new Response("Assignment not found on this template.", {
      status: 400,
    });
  }
}

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  const actionType = readString(formData, "_action");
  const currentHandle = readString(formData, "currentHandle", params.templateId ?? "");

  const currentRecord = await getTemplate(session.shop, currentHandle);

  if (!currentRecord) {
    throw new Response("Template not found", { status: 404 });
  }

  const { builder } = currentRecord;
  const templateId = readString(formData, "templateId", builder.templateId);

  if (templateId !== builder.templateId) {
    throw new Response("Template mismatch.", { status: 400 });
  }

  if (actionType === "update_template") {
    const nextHandle = await updateTemplateBasics(session.shop, templateId, {
      activeProducts: readNumber(formData, "activeProducts", 0),
      averageLift: readString(formData, "averageLift", "N/A"),
      basePrice: readNumber(formData, "basePrice", 0),
      category: readString(formData, "category", "Custom configuration"),
      completionRate: readString(formData, "completionRate", "0%"),
      currencyCode: readString(formData, "currencyCode", "USD") || "USD",
      description: readString(
        formData,
        "description",
        "Describe the storefront use case for this template.",
      ),
      name: readString(formData, "name", "Untitled template") || "Untitled template",
      stylePresetId: readString(formData, "stylePresetId") || null,
      useCase: readString(formData, "useCase", "Reusable option set"),
    });

    return redirect(`/app/templates/${nextHandle}`);
  }

  if (actionType === "delete_template") {
    await deleteTemplate(templateId);
    return redirect("/app/templates");
  }

  if (actionType === "create_section") {
    await createSection(templateId);
    return redirect(`/app/templates/${currentHandle}`);
  }

  if (actionType === "update_section") {
    const sectionId = readString(formData, "sectionId");
    ensureSectionBelongsToTemplate(sectionId, builder.sections);

    await updateSection(sectionId, {
      description: readString(formData, "description"),
      layout: parseSectionLayout(readString(formData, "layout", "single")),
      title: readString(formData, "title", "Untitled section") || "Untitled section",
    });

    return redirect(`/app/templates/${currentHandle}`);
  }

  if (actionType === "delete_section") {
    const sectionId = readString(formData, "sectionId");
    ensureSectionBelongsToTemplate(sectionId, builder.sections);
    await deleteSection(sectionId);
    return redirect(`/app/templates/${currentHandle}`);
  }

  if (actionType === "create_field") {
    const sectionKey = readString(formData, "sectionKey");

    if (!builder.sections.some((section) => section.key === sectionKey)) {
      throw new Response("Section not found on this template.", { status: 400 });
    }

    await createField(
      templateId,
      sectionKey,
      parseFieldType(readString(formData, "type", "text")),
      readString(formData, "label", "New field") || "New field",
    );

    return redirect(`/app/templates/${currentHandle}`);
  }

  if (actionType === "update_field") {
    const fieldId = readString(formData, "fieldId");
    ensureFieldBelongsToTemplate(fieldId, builder.fields);

    const type = parseFieldType(readString(formData, "type", "text"));
    const sectionKey = readString(formData, "sectionKey");

    if (!builder.sections.some((section) => section.key === sectionKey)) {
      throw new Response("Destination section not found on this template.", {
        status: 400,
      });
    }

    await updateField(fieldId, {
      choices: parseChoices(formData),
      conditions: parseConditions(formData, "fieldCondition"),
      defaultValue: parseDefaultValue(readString(formData, "defaultValue"), type),
      helpText: readString(formData, "helpText"),
      inputSuffix: readString(formData, "inputSuffix"),
      label: readString(formData, "label", "Untitled field") || "Untitled field",
      placeholder: readString(formData, "placeholder"),
      priceAdjustment: parsePriceAdjustment(
        readOptionalString(formData, "priceAdjustmentAmount"),
        readOptionalString(formData, "priceAdjustmentType"),
        readOptionalString(formData, "priceAdjustmentLabel"),
      ),
      required: formData.get("required") === "true",
      sectionKey,
      type,
      validation: parseValidation(formData),
    });

    return redirect(`/app/templates/${currentHandle}`);
  }

  if (actionType === "delete_field") {
    const fieldId = readString(formData, "fieldId");
    ensureFieldBelongsToTemplate(fieldId, builder.fields);
    await deleteField(fieldId);
    return redirect(`/app/templates/${currentHandle}`);
  }

  if (actionType === "create_assignment") {
    await createAssignment(templateId, {
      coverageCount: readNumber(formData, "coverageCount", 1),
      handle: readString(formData, "handle", "target-handle") || "target-handle",
      label: readString(formData, "label", "Target label") || "Target label",
      type: parseAssignmentType(readString(formData, "type", "product")),
    });

    return redirect(`/app/templates/${currentHandle}`);
  }

  if (actionType === "update_assignment") {
    const assignmentId = readString(formData, "assignmentId");
    ensureAssignmentBelongsToTemplate(assignmentId, builder.assignments);

    await updateAssignment(assignmentId, {
      coverageCount: readNumber(formData, "coverageCount", 0),
      handle: readString(formData, "handle", "target-handle") || "target-handle",
      label: readString(formData, "label", "Target label") || "Target label",
      type: parseAssignmentType(readString(formData, "type", "product")),
    });

    return redirect(`/app/templates/${currentHandle}`);
  }

  if (actionType === "delete_assignment") {
    const assignmentId = readString(formData, "assignmentId");
    ensureAssignmentBelongsToTemplate(assignmentId, builder.assignments);
    await deleteAssignment(assignmentId);
    return redirect(`/app/templates/${currentHandle}`);
  }

  return null;
};

function buildChoiceRows(choices: FieldChoice[]) {
  const rows = choices.map((choice) => ({
    colorHex: choice.colorHex ?? "",
    conditionFieldId: choice.conditions?.[0]?.fieldId ?? "",
    conditionOperator: choice.conditions?.[0]?.operator ?? "equals",
    conditionValue: String(choice.conditions?.[0]?.value ?? ""),
    helpText: choice.helpText ?? "",
    id: choice.id,
    label: choice.label,
    pricingAmount: String(choice.priceAdjustment?.amount ?? ""),
    pricingLabel: choice.priceAdjustment?.label ?? "",
    pricingType: choice.priceAdjustment?.type ?? "fixed",
    value: choice.value,
  }));

  while (rows.length < Math.max(4, choices.length + 2)) {
    rows.push({
      colorHex: "",
      conditionFieldId: "",
      conditionOperator: "equals",
      conditionValue: "",
      helpText: "",
      id: "",
      label: "",
      pricingAmount: "",
      pricingLabel: "",
      pricingType: "fixed",
      value: "",
    });
  }

  return rows;
}

function buildConditionRows(conditions: FieldCondition[]) {
  const rows = conditions.map((condition) => ({
    fieldId: condition.fieldId,
    operator: condition.operator,
    value: String(condition.value ?? ""),
  }));

  while (rows.length < Math.max(3, conditions.length + 1)) {
    rows.push({
      fieldId: "",
      operator: "equals",
      value: "",
    });
  }

  return rows;
}

function getAssignmentDatalistId(type: AssignmentType) {
  switch (type) {
    case "collection":
      return "assignment-collections";
    case "product_type":
      return "assignment-product-types";
    case "template":
      return "assignment-templates";
    default:
      return "assignment-products";
  }
}

export default function TemplateDetailPage() {
  const {
    builder,
    currentHandle,
    logicRuleCount,
    preset,
    presets,
    resourceSuggestions,
    template,
  } = useLoaderData<typeof loader>();

  return (
    <Page>
      <TitleBar title={template.name} />
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between" blockAlign="start">
                  <BlockStack gap="200">
                    <InlineStack gap="200">
                      <Badge>{template.category}</Badge>
                      <Badge>{template.metrics.averageLift}</Badge>
                    </InlineStack>
                    <Text as="h1" variant="headingLg">
                      {template.name}
                    </Text>
                    <p style={subtleParagraphStyle}>{template.summary}</p>
                  </BlockStack>

                  <InlineStack gap="200">
                    <Button url="/app/preview">Live preview</Button>
                    <Button url="/app/templates" variant="primary">
                      Back to library
                    </Button>
                  </InlineStack>
                </InlineStack>

                <div style={metricGridStyle}>
                  <Metric label="Sections" value={String(template.sections.length)} />
                  <Metric label="Fields" value={String(template.fields.length)} />
                  <Metric label="Logic rules" value={String(logicRuleCount)} />
                  <Metric
                    label="Assigned products"
                    value={String(template.metrics.activeProducts)}
                  />
                </div>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        <Layout>
          <Layout.Section>
            <BlockStack gap="400">
              <Card>
                <BlockStack gap="300">
                  <InlineStack align="space-between" blockAlign="center">
                    <Text as="h2" variant="headingMd">
                      Template basics
                    </Text>
                    <Form method="post">
                      <input type="hidden" name="_action" value="delete_template" />
                      <input type="hidden" name="currentHandle" value={currentHandle} />
                      <input type="hidden" name="templateId" value={builder.templateId} />
                      <Button submit tone="critical">
                        Delete template
                      </Button>
                    </Form>
                  </InlineStack>

                  <Form method="post">
                    <input type="hidden" name="_action" value="update_template" />
                    <input type="hidden" name="currentHandle" value={currentHandle} />
                    <input type="hidden" name="templateId" value={builder.templateId} />
                    <div style={editorGridStyle}>
                      <FieldShell label="Template name">
                        <input
                          name="name"
                          defaultValue={template.name}
                          style={inputStyle}
                        />
                      </FieldShell>
                      <FieldShell label="Category">
                        <input
                          name="category"
                          defaultValue={template.category}
                          style={inputStyle}
                        />
                      </FieldShell>
                      <FieldShell label="Use case">
                        <input
                          name="useCase"
                          defaultValue={template.useCase}
                          style={inputStyle}
                        />
                      </FieldShell>
                      <FieldShell label="Currency">
                        <input
                          name="currencyCode"
                          defaultValue={template.currencyCode}
                          style={inputStyle}
                        />
                      </FieldShell>
                      <FieldShell label="Base price">
                        <input
                          type="number"
                          step="0.01"
                          name="basePrice"
                          defaultValue={template.basePrice}
                          style={inputStyle}
                        />
                      </FieldShell>
                      <FieldShell label="Assigned products">
                        <input
                          type="number"
                          min="0"
                          name="activeProducts"
                          defaultValue={template.metrics.activeProducts}
                          style={inputStyle}
                        />
                      </FieldShell>
                      <FieldShell label="Completion rate">
                        <input
                          name="completionRate"
                          defaultValue={template.metrics.completionRate}
                          style={inputStyle}
                        />
                      </FieldShell>
                      <FieldShell label="Average lift">
                        <input
                          name="averageLift"
                          defaultValue={template.metrics.averageLift}
                          style={inputStyle}
                        />
                      </FieldShell>
                      <FieldShell label="Style preset">
                        <select
                          name="stylePresetId"
                          defaultValue={template.stylePresetId}
                          style={inputStyle}
                        >
                          <option value="">No preset selected</option>
                          {presets.map((stylePreset) => (
                            <option key={stylePreset.id} value={stylePreset.id}>
                              {stylePreset.name}
                            </option>
                          ))}
                        </select>
                      </FieldShell>
                      <FieldShell label="Summary" wide>
                        <textarea
                          name="description"
                          defaultValue={template.summary}
                          rows={4}
                          style={textareaStyle}
                        />
                      </FieldShell>
                    </div>

                    <div style={actionRowStyle}>
                      <Button submit variant="primary">
                        Save template
                      </Button>
                    </div>
                  </Form>
                </BlockStack>
              </Card>

              {builder.sections.map((section) => {
                const sectionFields = builder.fields.filter(
                  (field) => field.sectionKey === section.key,
                );

                return (
                  <Card key={section.dbId}>
                    <BlockStack gap="400">
                      <InlineStack align="space-between" blockAlign="center">
                        <div>
                          <Text as="h2" variant="headingMd">
                            {section.title}
                          </Text>
                          <p style={sectionMetaStyle}>
                            {section.key} • {section.layout}
                          </p>
                        </div>

                        <Form method="post">
                          <input type="hidden" name="_action" value="delete_section" />
                          <input type="hidden" name="currentHandle" value={currentHandle} />
                          <input type="hidden" name="templateId" value={builder.templateId} />
                          <input type="hidden" name="sectionId" value={section.dbId} />
                          <Button submit tone="critical">
                            Delete section
                          </Button>
                        </Form>
                      </InlineStack>

                      <Form method="post">
                        <input type="hidden" name="_action" value="update_section" />
                        <input type="hidden" name="currentHandle" value={currentHandle} />
                        <input type="hidden" name="templateId" value={builder.templateId} />
                        <input type="hidden" name="sectionId" value={section.dbId} />

                        <div style={editorGridStyle}>
                          <FieldShell label="Section title">
                            <input
                              name="title"
                              defaultValue={section.title}
                              style={inputStyle}
                            />
                          </FieldShell>
                          <FieldShell label="Layout">
                            <select
                              name="layout"
                              defaultValue={section.layout}
                              style={inputStyle}
                            >
                              <option value="single">single</option>
                              <option value="two-column">two-column</option>
                            </select>
                          </FieldShell>
                          <FieldShell label="Description" wide>
                            <textarea
                              name="description"
                              defaultValue={section.description}
                              rows={3}
                              style={textareaStyle}
                            />
                          </FieldShell>
                        </div>

                        <div style={actionRowStyle}>
                          <Button submit>Save section</Button>
                        </div>
                      </Form>

                      <div style={stackStyle}>
                        {sectionFields.map((field) => (
                          <div key={field.dbId} style={builderCardStyle}>
                            <BlockStack gap="300">
                              <InlineStack align="space-between" blockAlign="start">
                                <BlockStack gap="100">
                                  <Text as="h3" variant="headingSm">
                                    {field.label}
                                  </Text>
                                  <p style={sectionMetaStyle}>
                                    {field.key} • {formatFieldType(field.type)}
                                  </p>
                                </BlockStack>
                                <InlineStack gap="200">
                                  {field.required ? <Pill text="Required" /> : null}
                                  {field.conditions.length > 0 ? (
                                    <Pill text={`${field.conditions.length} rule(s)`} />
                                  ) : null}
                                </InlineStack>
                              </InlineStack>

                              <Form method="post">
                                <input type="hidden" name="_action" value="update_field" />
                                <input
                                  type="hidden"
                                  name="currentHandle"
                                  value={currentHandle}
                                />
                                <input
                                  type="hidden"
                                  name="templateId"
                                  value={builder.templateId}
                                />
                                <input type="hidden" name="fieldId" value={field.dbId} />

                                <div style={editorGridStyle}>
                                  <FieldShell label="Field label">
                                    <input
                                      name="label"
                                      defaultValue={field.label}
                                      style={inputStyle}
                                    />
                                  </FieldShell>
                                  <FieldShell label="Type">
                                    <select
                                      name="type"
                                      defaultValue={field.type}
                                      style={inputStyle}
                                    >
                                      {FIELD_TYPES.map((fieldType) => (
                                        <option key={fieldType} value={fieldType}>
                                          {formatFieldType(fieldType)}
                                        </option>
                                      ))}
                                    </select>
                                  </FieldShell>
                                  <FieldShell label="Section">
                                    <select
                                      name="sectionKey"
                                      defaultValue={field.sectionKey}
                                      style={inputStyle}
                                    >
                                      {builder.sections.map((sectionOption) => (
                                        <option
                                          key={sectionOption.key}
                                          value={sectionOption.key}
                                        >
                                          {sectionOption.title}
                                        </option>
                                      ))}
                                    </select>
                                  </FieldShell>
                                  <FieldShell label="Required">
                                    <select
                                      name="required"
                                      defaultValue={field.required ? "true" : "false"}
                                      style={inputStyle}
                                    >
                                      <option value="false">No</option>
                                      <option value="true">Yes</option>
                                    </select>
                                  </FieldShell>
                                  <FieldShell label="Placeholder">
                                    <input
                                      name="placeholder"
                                      defaultValue={field.placeholder}
                                      style={inputStyle}
                                    />
                                  </FieldShell>
                                  <FieldShell label="Input suffix">
                                    <input
                                      name="inputSuffix"
                                      defaultValue={field.inputSuffix}
                                      style={inputStyle}
                                    />
                                  </FieldShell>
                                  <FieldShell label="Default value">
                                    <input
                                      name="defaultValue"
                                      defaultValue={
                                        Array.isArray(field.defaultValue)
                                          ? JSON.stringify(field.defaultValue)
                                          : String(field.defaultValue ?? "")
                                      }
                                      style={inputStyle}
                                    />
                                  </FieldShell>
                                  <FieldShell label="Help text" wide>
                                    <textarea
                                      name="helpText"
                                      defaultValue={field.helpText}
                                      rows={3}
                                      style={textareaStyle}
                                    />
                                  </FieldShell>
                                  <FieldShell
                                    label="Price adjustment"
                                    help="Leave amount empty if this field should not change price."
                                    wide
                                  >
                                    <div style={nestedGridStyle}>
                                      <input
                                        name="priceAdjustmentAmount"
                                        type="number"
                                        step="0.01"
                                        placeholder="Amount"
                                        defaultValue={
                                          field.priceAdjustment?.amount ?? ""
                                        }
                                        style={inputStyle}
                                      />
                                      <select
                                        name="priceAdjustmentType"
                                        defaultValue={
                                          field.priceAdjustment?.type ?? "fixed"
                                        }
                                        style={inputStyle}
                                      >
                                        <option value="fixed">fixed amount</option>
                                        <option value="percentage">percentage</option>
                                      </select>
                                      <input
                                        name="priceAdjustmentLabel"
                                        placeholder="Pricing label"
                                        defaultValue={
                                          field.priceAdjustment?.label ?? ""
                                        }
                                        style={inputStyle}
                                      />
                                    </div>
                                  </FieldShell>
                                  <FieldShell
                                    label="Validation rules"
                                    help="Structured validation replaces the raw JSON editor."
                                    wide
                                  >
                                    <div style={nestedGridStyle}>
                                      <input
                                        type="number"
                                        min="0"
                                        name="validationMinLength"
                                        placeholder="Min length"
                                        defaultValue={field.validation?.minLength ?? ""}
                                        style={inputStyle}
                                      />
                                      <input
                                        type="number"
                                        min="0"
                                        name="validationMaxLength"
                                        placeholder="Max length"
                                        defaultValue={field.validation?.maxLength ?? ""}
                                        style={inputStyle}
                                      />
                                      <input
                                        type="number"
                                        step="0.01"
                                        name="validationMinValue"
                                        placeholder="Min value"
                                        defaultValue={field.validation?.minValue ?? ""}
                                        style={inputStyle}
                                      />
                                      <input
                                        type="number"
                                        step="0.01"
                                        name="validationMaxValue"
                                        placeholder="Max value"
                                        defaultValue={field.validation?.maxValue ?? ""}
                                        style={inputStyle}
                                      />
                                      <input
                                        type="number"
                                        min="1"
                                        name="validationMaxFiles"
                                        placeholder="Max files"
                                        defaultValue={field.validation?.maxFiles ?? ""}
                                        style={inputStyle}
                                      />
                                      <input
                                        name="validationAllowedFileTypes"
                                        placeholder="Allowed file types: pdf, ai, png"
                                        defaultValue={
                                          field.validation?.allowedFileTypes?.join(", ") ?? ""
                                        }
                                        style={inputStyle}
                                      />
                                    </div>
                                  </FieldShell>
                                  <FieldShell
                                    label="Field visibility rules"
                                    help="Show this field only when these earlier selections match."
                                    wide
                                  >
                                    <div style={stackStyle}>
                                      {buildConditionRows(field.conditions).map(
                                        (conditionRow, index) => (
                                          <div
                                            key={`${field.dbId}-condition-row-${index}`}
                                            style={conditionGridStyle}
                                          >
                                            <select
                                              name="fieldConditionFieldId"
                                              defaultValue={conditionRow.fieldId}
                                              style={inputStyle}
                                            >
                                              <option value="">No rule</option>
                                              {builder.fields
                                                .filter(
                                                  (sourceField) =>
                                                    sourceField.dbId !== field.dbId,
                                                )
                                                .map((sourceField) => (
                                                  <option
                                                    key={sourceField.dbId}
                                                    value={sourceField.key}
                                                  >
                                                    {sourceField.label}
                                                  </option>
                                                ))}
                                            </select>
                                            <select
                                              name="fieldConditionOperator"
                                              defaultValue={conditionRow.operator}
                                              style={inputStyle}
                                            >
                                              {CONDITION_OPERATORS.map((operator) => (
                                                <option key={operator} value={operator}>
                                                  {operator}
                                                </option>
                                              ))}
                                            </select>
                                            <input
                                              name="fieldConditionValue"
                                              placeholder="Expected value"
                                              defaultValue={conditionRow.value}
                                              style={inputStyle}
                                            />
                                          </div>
                                        ),
                                      )}
                                    </div>
                                  </FieldShell>
                                  {["select", "radio", "checkbox"].includes(field.type) ? (
                                    <FieldShell
                                      label="Choice builder"
                                      help="Edit labels, values, pricing, and one optional visibility rule for each choice."
                                      wide
                                    >
                                      <div style={stackStyle}>
                                        {buildChoiceRows(field.choices).map((choiceRow, index) => (
                                          <div
                                            key={`${field.dbId}-choice-row-${index}`}
                                            style={choiceBuilderCardStyle}
                                          >
                                            <div style={choiceGridStyle}>
                                              <input
                                                name="choiceId"
                                                placeholder="Choice id"
                                                defaultValue={choiceRow.id}
                                                style={inputStyle}
                                              />
                                              <input
                                                name="choiceLabel"
                                                placeholder="Choice label"
                                                defaultValue={choiceRow.label}
                                                style={inputStyle}
                                              />
                                              <input
                                                name="choiceValue"
                                                placeholder="Choice value"
                                                defaultValue={choiceRow.value}
                                                style={inputStyle}
                                              />
                                              <input
                                                name="choiceHelpText"
                                                placeholder="Help text"
                                                defaultValue={choiceRow.helpText}
                                                style={inputStyle}
                                              />
                                              <input
                                                name="choiceColorHex"
                                                placeholder="Color hex"
                                                defaultValue={choiceRow.colorHex}
                                                style={inputStyle}
                                              />
                                            </div>

                                            <div style={conditionGridStyle}>
                                              <input
                                                type="number"
                                                step="0.01"
                                                name="choicePricingAmount"
                                                placeholder="Choice price"
                                                defaultValue={choiceRow.pricingAmount}
                                                style={inputStyle}
                                              />
                                              <select
                                                name="choicePricingType"
                                                defaultValue={choiceRow.pricingType}
                                                style={inputStyle}
                                              >
                                                <option value="fixed">fixed amount</option>
                                                <option value="percentage">percentage</option>
                                              </select>
                                              <input
                                                name="choicePricingLabel"
                                                placeholder="Choice price label"
                                                defaultValue={choiceRow.pricingLabel}
                                                style={inputStyle}
                                              />
                                            </div>

                                            <div style={conditionGridStyle}>
                                              <select
                                                name="choiceConditionFieldId"
                                                defaultValue={choiceRow.conditionFieldId}
                                                style={inputStyle}
                                              >
                                                <option value="">Always visible</option>
                                                {builder.fields
                                                  .filter(
                                                    (sourceField) =>
                                                      sourceField.dbId !== field.dbId,
                                                  )
                                                  .map((sourceField) => (
                                                    <option
                                                      key={`${field.dbId}-${sourceField.dbId}`}
                                                      value={sourceField.key}
                                                    >
                                                      {sourceField.label}
                                                    </option>
                                                  ))}
                                              </select>
                                              <select
                                                name="choiceConditionOperator"
                                                defaultValue={choiceRow.conditionOperator}
                                                style={inputStyle}
                                              >
                                                {CONDITION_OPERATORS.map((operator) => (
                                                  <option key={operator} value={operator}>
                                                    {operator}
                                                  </option>
                                                ))}
                                              </select>
                                              <input
                                                name="choiceConditionValue"
                                                placeholder="Choice visibility value"
                                                defaultValue={choiceRow.conditionValue}
                                                style={inputStyle}
                                              />
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </FieldShell>
                                  ) : null}
                                </div>

                                <InlineStack gap="200" align="space-between">
                                  <InlineStack gap="200">
                                    {summarizeValidation({
                                      ...field,
                                      id: field.key,
                                      sectionId: field.sectionKey,
                                    }).map((item) => (
                                      <Pill key={`${field.dbId}-${item}`} text={item} />
                                    ))}
                                    {field.priceAdjustment ? (
                                      <Pill
                                        text={`Price ${formatPriceAdjustment(
                                          field.priceAdjustment,
                                          template.currencyCode,
                                        )}`}
                                      />
                                    ) : null}
                                  </InlineStack>

                                  <InlineStack gap="200">
                                    <Button submit>Save field</Button>
                                  </InlineStack>
                                </InlineStack>
                              </Form>

                              {field.conditions.length > 0 ? (
                                <div style={stackStyle}>
                                  {field.conditions.map((condition, index) => (
                                    <Pill
                                      key={`${field.dbId}-condition-${index}`}
                                      text={describeCondition(
                                        condition,
                                        template,
                                      )}
                                    />
                                  ))}
                                </div>
                              ) : null}

                              <Form method="post">
                                <input type="hidden" name="_action" value="delete_field" />
                                <input
                                  type="hidden"
                                  name="currentHandle"
                                  value={currentHandle}
                                />
                                <input
                                  type="hidden"
                                  name="templateId"
                                  value={builder.templateId}
                                />
                                <input type="hidden" name="fieldId" value={field.dbId} />
                                <Button submit tone="critical">
                                  Delete field
                                </Button>
                              </Form>
                            </BlockStack>
                          </div>
                        ))}
                      </div>

                      <Form method="post">
                        <input type="hidden" name="_action" value="create_field" />
                        <input type="hidden" name="currentHandle" value={currentHandle} />
                        <input type="hidden" name="templateId" value={builder.templateId} />
                        <input type="hidden" name="sectionKey" value={section.key} />

                        <div style={compactEditorGridStyle}>
                          <FieldShell label="New field label">
                            <input
                              name="label"
                              defaultValue="New field"
                              style={inputStyle}
                            />
                          </FieldShell>
                          <FieldShell label="Field type">
                            <select name="type" defaultValue="text" style={inputStyle}>
                              {FIELD_TYPES.map((fieldType) => (
                                <option key={fieldType} value={fieldType}>
                                  {formatFieldType(fieldType)}
                                </option>
                              ))}
                            </select>
                          </FieldShell>
                        </div>

                        <div style={actionRowStyle}>
                          <Button submit variant="primary">
                            Add field to {section.title}
                          </Button>
                        </div>
                      </Form>
                    </BlockStack>
                  </Card>
                );
              })}

              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Add section
                  </Text>
                  <Form method="post">
                    <input type="hidden" name="_action" value="create_section" />
                    <input type="hidden" name="currentHandle" value={currentHandle} />
                    <input type="hidden" name="templateId" value={builder.templateId} />
                    <Button submit variant="primary">
                      Create section
                    </Button>
                  </Form>
                </BlockStack>
              </Card>
            </BlockStack>
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <BlockStack gap="500">
              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Assignment logic
                  </Text>
                  {builder.assignments.map((assignment) => (
                    <div key={assignment.dbId} style={builderCardStyle}>
                      <BlockStack gap="300">
                        <InlineStack align="space-between" blockAlign="center">
                          <Badge>{assignment.type}</Badge>
                          <Pill text={`${assignment.coverageCount} product(s)`} />
                        </InlineStack>

                        <Form method="post">
                          <input
                            type="hidden"
                            name="_action"
                            value="update_assignment"
                          />
                          <input
                            type="hidden"
                            name="currentHandle"
                            value={currentHandle}
                          />
                          <input
                            type="hidden"
                            name="templateId"
                            value={builder.templateId}
                          />
                          <input
                            type="hidden"
                            name="assignmentId"
                            value={assignment.dbId}
                          />

                          <div style={stackStyle}>
                            <FieldShell label="Scope">
                              <select
                                name="type"
                                defaultValue={assignment.type}
                                style={inputStyle}
                              >
                                {ASSIGNMENT_TYPES.map((assignmentType) => (
                                  <option key={assignmentType} value={assignmentType}>
                                    {assignmentType}
                                  </option>
                                ))}
                              </select>
                            </FieldShell>
                            <FieldShell label="Label">
                              <input
                                name="label"
                                defaultValue={assignment.label}
                                style={inputStyle}
                              />
                            </FieldShell>
                            <FieldShell label="Handle or identifier">
                              <input
                                name="handle"
                                list={getAssignmentDatalistId(assignment.type)}
                                defaultValue={assignment.handle}
                                style={inputStyle}
                              />
                            </FieldShell>
                            <FieldShell label="Coverage count">
                              <input
                                type="number"
                                min="0"
                                name="coverageCount"
                                defaultValue={assignment.coverageCount}
                                style={inputStyle}
                              />
                            </FieldShell>
                          </div>

                          <div style={actionRowStyle}>
                            <Button submit>Save assignment</Button>
                          </div>
                        </Form>

                        <Form method="post">
                          <input
                            type="hidden"
                            name="_action"
                            value="delete_assignment"
                          />
                          <input
                            type="hidden"
                            name="currentHandle"
                            value={currentHandle}
                          />
                          <input
                            type="hidden"
                            name="templateId"
                            value={builder.templateId}
                          />
                          <input
                            type="hidden"
                            name="assignmentId"
                            value={assignment.dbId}
                          />
                          <Button submit tone="critical">
                            Delete
                          </Button>
                        </Form>
                      </BlockStack>
                    </div>
                  ))}

                  <Form method="post">
                    <input type="hidden" name="_action" value="create_assignment" />
                    <input type="hidden" name="currentHandle" value={currentHandle} />
                    <input type="hidden" name="templateId" value={builder.templateId} />

                    <div style={stackStyle}>
                      <FieldShell label="Scope">
                        <select name="type" defaultValue="product" style={inputStyle}>
                          {ASSIGNMENT_TYPES.map((assignmentType) => (
                            <option key={assignmentType} value={assignmentType}>
                              {assignmentType}
                            </option>
                          ))}
                        </select>
                      </FieldShell>
                      <FieldShell label="Label">
                        <input
                          name="label"
                          defaultValue="New assignment"
                          style={inputStyle}
                        />
                      </FieldShell>
                      <FieldShell label="Handle or identifier">
                        <input
                          name="handle"
                          list="assignment-products"
                          defaultValue="target-handle"
                          style={inputStyle}
                        />
                      </FieldShell>
                      <FieldShell label="Coverage count">
                        <input
                          type="number"
                          min="0"
                          name="coverageCount"
                          defaultValue={1}
                          style={inputStyle}
                        />
                      </FieldShell>
                    </div>

                    <div style={actionRowStyle}>
                      <Button submit variant="primary">
                        Add assignment
                      </Button>
                    </div>
                  </Form>
                </BlockStack>
              </Card>

              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Design preset
                  </Text>
                  <div
                    style={{
                      background: preset?.tokens.background ?? "#f5f7fb",
                      border: `1px solid ${preset?.tokens.border ?? "#d9e1f2"}`,
                      borderRadius: "18px",
                      padding: "1rem",
                    }}
                  >
                    <div
                      style={{
                        color: preset?.tokens.text ?? "#172033",
                        fontWeight: 700,
                      }}
                    >
                      {preset?.name ?? "Preset unavailable"}
                    </div>
                    <p
                      style={{
                        color: preset?.tokens.subtleText ?? "#5b6780",
                        margin: "0.45rem 0 0",
                      }}
                    >
                      {preset?.description ?? "Assign a style preset in the form above."}
                    </p>
                  </div>
                </BlockStack>
              </Card>

              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Shopify resource suggestions
                  </Text>
                  <Pill text={`Store: ${resourceSuggestions.shop.name}`} />
                  <Pill text={`${resourceSuggestions.products.length} recent products`} />
                  <Pill text={`${resourceSuggestions.collections.length} collections`} />
                  <Pill text={`${resourceSuggestions.productTypes.length} product types`} />
                  <div style={stackStyle}>
                    <Text as="p" variant="bodySm">
                      Recent products:{" "}
                      {resourceSuggestions.products
                        .slice(0, 4)
                        .map((product) => product.handle)
                        .join(", ")}
                    </Text>
                    <Text as="p" variant="bodySm">
                      Collections:{" "}
                      {resourceSuggestions.collections
                        .slice(0, 4)
                        .map((collection) => collection.handle)
                        .join(", ")}
                    </Text>
                    <Text as="p" variant="bodySm">
                      Product types:{" "}
                      {resourceSuggestions.productTypes.slice(0, 4).join(", ")}
                    </Text>
                  </div>
                </BlockStack>
              </Card>

              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Builder notes
                  </Text>
                  <Pill text="Structured editors now cover pricing, choices, logic, and validation." />
                  <Pill text="Template name updates the storefront handle automatically." />
                  <Pill text="Assignments drive the storefront app-proxy match logic." />
                  <Pill text="Preview route uses the same saved database records." />
                  <Pill text="Choice rows support one visibility dependency per choice." />
                </BlockStack>
              </Card>
            </BlockStack>
          </Layout.Section>
        </Layout>
      </BlockStack>
      <datalist id="assignment-products">
        {resourceSuggestions.products.map((product) => (
          <option key={product.id} value={product.handle}>
            {product.label}
          </option>
        ))}
      </datalist>
      <datalist id="assignment-collections">
        {resourceSuggestions.collections.map((collection) => (
          <option key={collection.id} value={collection.handle}>
            {collection.label}
          </option>
        ))}
      </datalist>
      <datalist id="assignment-product-types">
        {resourceSuggestions.productTypes.map((productType) => (
          <option key={productType} value={productType} />
        ))}
      </datalist>
      <datalist id="assignment-templates">
        {resourceSuggestions.templates.map((templateHandle) => (
          <option key={templateHandle} value={templateHandle} />
        ))}
      </datalist>
    </Page>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div style={metricCardStyle}>
      <div style={metricLabelStyle}>{label}</div>
      <div style={metricValueStyle}>{value}</div>
    </div>
  );
}

function FieldShell({
  children,
  help,
  label,
  wide = false,
}: {
  children: ReactNode;
  help?: string;
  label: string;
  wide?: boolean;
}) {
  return (
    <div style={wide ? fieldShellWideStyle : undefined}>
      <label style={fieldLabelStyle}>
        <span>{label}</span>
        {children}
      </label>
      {help ? <div style={fieldHelpStyle}>{help}</div> : null}
    </div>
  );
}

function Pill({ text }: { text: string }) {
  return (
    <span style={pillStyle}>
      {text}
    </span>
  );
}

const subtleParagraphStyle = {
  color: "var(--p-color-text-secondary)",
  margin: 0,
  maxWidth: "72ch",
} satisfies CSSProperties;

const metricGridStyle = {
  display: "grid",
  gap: "0.8rem",
  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
} satisfies CSSProperties;

const metricCardStyle = {
  background: "var(--p-color-bg-surface-secondary)",
  borderRadius: "16px",
  padding: "0.95rem 1rem",
} satisfies CSSProperties;

const metricLabelStyle = {
  color: "var(--p-color-text-secondary)",
  fontSize: "0.82rem",
} satisfies CSSProperties;

const metricValueStyle = {
  fontSize: "1.35rem",
  fontWeight: 700,
} satisfies CSSProperties;

const sectionMetaStyle = {
  color: "var(--p-color-text-secondary)",
  margin: "0.35rem 0 0",
} satisfies CSSProperties;

const editorGridStyle = {
  display: "grid",
  gap: "0.9rem",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
} satisfies CSSProperties;

const compactEditorGridStyle = {
  display: "grid",
  gap: "0.9rem",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
} satisfies CSSProperties;

const nestedGridStyle = {
  display: "grid",
  gap: "0.75rem",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
} satisfies CSSProperties;

const conditionGridStyle = {
  display: "grid",
  gap: "0.75rem",
  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
} satisfies CSSProperties;

const choiceGridStyle = {
  display: "grid",
  gap: "0.75rem",
  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
} satisfies CSSProperties;

const builderCardStyle = {
  background: "var(--p-color-bg-surface-secondary)",
  border: "1px solid var(--p-color-border-secondary)",
  borderRadius: "18px",
  padding: "1rem",
} satisfies CSSProperties;

const choiceBuilderCardStyle = {
  ...builderCardStyle,
  padding: "0.9rem",
} satisfies CSSProperties;

const stackStyle = {
  display: "grid",
  gap: "0.75rem",
} satisfies CSSProperties;

const actionRowStyle = {
  display: "flex",
  justifyContent: "flex-start",
  marginTop: "1rem",
} satisfies CSSProperties;

const fieldLabelStyle = {
  display: "grid",
  gap: "0.35rem",
  fontSize: "0.85rem",
  fontWeight: 700,
} satisfies CSSProperties;

const fieldHelpStyle = {
  color: "var(--p-color-text-secondary)",
  fontSize: "0.78rem",
  lineHeight: 1.45,
  marginTop: "0.25rem",
} satisfies CSSProperties;

const fieldShellWideStyle = {
  gridColumn: "1 / -1",
} satisfies CSSProperties;

const pillStyle = {
  background: "var(--p-color-bg-surface-tertiary)",
  borderRadius: "999px",
  display: "inline-flex",
  fontSize: "0.78rem",
  padding: "0.35rem 0.7rem",
  width: "fit-content",
} satisfies CSSProperties;

const inputStyle = {
  border: "1px solid var(--p-color-border-secondary)",
  borderRadius: "12px",
  font: "inherit",
  padding: "0.65rem 0.75rem",
  width: "100%",
} satisfies CSSProperties;

const textareaStyle = {
  ...inputStyle,
  minHeight: "96px",
} satisfies CSSProperties;
