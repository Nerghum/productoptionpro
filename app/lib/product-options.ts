export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "select"
  | "radio"
  | "checkbox"
  | "toggle"
  | "date"
  | "color"
  | "file"
  | "image";

export type PriceAdjustment = {
  amount: number;
  type?: "fixed" | "percentage";
  label?: string;
};

export type FieldCondition = {
  fieldId: string;
  operator: "equals" | "notEquals" | "includes" | "truthy" | "greaterThan";
  value?: string | number | boolean;
};

export type ValidationRule = {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  minValue?: number;
  maxValue?: number;
  allowedFileTypes?: string[];
  maxFiles?: number;
};

export type FieldChoice = {
  id: string;
  label: string;
  value: string;
  helpText?: string;
  colorHex?: string;
  conditions?: FieldCondition[];
  priceAdjustment?: PriceAdjustment;
};

export type TemplateSection = {
  id: string;
  title: string;
  description: string;
  layout: "single" | "two-column";
};

export type TemplateAssignment = {
  id: string;
  type: "product" | "collection" | "product_type" | "template";
  label: string;
  handle: string;
  coverageCount: number;
};

export type StylePreset = {
  id: string;
  name: string;
  mood: string;
  description: string;
  previewLabel: string;
  labelPosition: "above" | "inline";
  layout: "stacked" | "split" | "compact";
  tokens: {
    background: string;
    surface: string;
    accent: string;
    border: string;
    text: string;
    subtleText: string;
    buttonBackground: string;
    buttonText: string;
    radius: number;
    fieldBackground: string;
    swatchShape: "circle" | "rounded-square";
    borderStyle: "solid" | "dashed" | "double";
    borderWidth: number;
    buttonStyle: "solid" | "outline" | "soft";
    checkboxStyle: "classic" | "card";
    fieldGap: number;
    fontFamily: string;
    fontSize: number;
    inputHeight: number;
    sectionPadding: number;
  };
};

export type FormValue = string | number | boolean | string[];
export type FormState = Record<string, FormValue>;

export type OptionField = {
  id: string;
  key: string;
  type: FieldType;
  label: string;
  helpText: string;
  placeholder?: string;
  sectionId: string;
  required?: boolean;
  defaultValue?: FormValue;
  inputSuffix?: string;
  choices?: FieldChoice[];
  conditions?: FieldCondition[];
  validation?: ValidationRule;
  priceAdjustment?: PriceAdjustment;
};

export type OptionTemplate = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  category: string;
  useCase: string;
  basePrice: number;
  currencyCode: string;
  stylePresetId: string;
  sections: TemplateSection[];
  fields: OptionField[];
  assignments: TemplateAssignment[];
  featuredHighlights: string[];
  metrics: {
    activeProducts: number;
    completionRate: string;
    averageLift: string;
  };
};

export type PriceLine = {
  label: string;
  amount: number;
};

export const DEFAULT_STYLE_TOKENS: StylePreset["tokens"] = {
  accent: "#1457ff",
  background: "#f5f7fb",
  border: "#d9e1f2",
  borderStyle: "solid",
  borderWidth: 1,
  buttonBackground: "#172033",
  buttonStyle: "solid",
  buttonText: "#ffffff",
  checkboxStyle: "classic",
  fieldBackground: "#ffffff",
  fieldGap: 16,
  fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
  fontSize: 15,
  inputHeight: 48,
  radius: 20,
  sectionPadding: 20,
  subtleText: "#5b6780",
  surface: "#ffffff",
  swatchShape: "circle",
  text: "#172033",
};

const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: "Single-line text",
  textarea: "Textarea",
  number: "Number",
  select: "Dropdown",
  radio: "Radio group",
  checkbox: "Checkboxes",
  toggle: "True / false toggle",
  date: "Date picker",
  color: "Color selector",
  file: "File upload",
  image: "Image upload",
};

export function formatFieldType(type: FieldType) {
  return FIELD_TYPE_LABELS[type];
}

export function formatCurrency(amount: number, currencyCode: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPriceAdjustment(
  adjustment: PriceAdjustment | undefined,
  currencyCode: string,
) {
  if (!adjustment) {
    return null;
  }

  if (adjustment.type === "percentage") {
    return `${adjustment.amount > 0 ? "+" : ""}${adjustment.amount}%`;
  }

  return `${adjustment.amount > 0 ? "+" : ""}${formatCurrency(
    adjustment.amount,
    currencyCode,
  )}`;
}

export function resolvePriceAdjustmentAmount(
  adjustment: PriceAdjustment | undefined,
  basePrice: number,
) {
  if (!adjustment) {
    return 0;
  }

  if (adjustment.type === "percentage") {
    return Number(((basePrice * adjustment.amount) / 100).toFixed(2));
  }

  return Number(adjustment.amount ?? 0);
}

function normalizeNumber(value: FormValue | undefined) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? null : parsed;
  }

  return null;
}

function hasValue(value: FormValue | undefined) {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return true;
  }

  return value !== undefined && value !== "";
}

function matchesCondition(condition: FieldCondition, values: FormState) {
  const current = values[condition.fieldId];

  switch (condition.operator) {
    case "truthy":
      return Boolean(current);
    case "equals":
      return current === condition.value;
    case "notEquals":
      return current !== condition.value;
    case "includes":
      return Array.isArray(current)
        ? current.includes(String(condition.value))
        : String(current ?? "").includes(String(condition.value ?? ""));
    case "greaterThan":
      return (normalizeNumber(current) ?? 0) > Number(condition.value ?? 0);
    default:
      return true;
  }
}

export function isFieldVisible(field: OptionField, values: FormState) {
  return (field.conditions ?? []).every((condition) =>
    matchesCondition(condition, values),
  );
}

export function isChoiceVisible(choice: FieldChoice, values: FormState) {
  return (choice.conditions ?? []).every((condition) =>
    matchesCondition(condition, values),
  );
}

export function getVisibleChoices(field: OptionField, values: FormState) {
  return (field.choices ?? []).filter((choice) => isChoiceVisible(choice, values));
}

export function getVisibleFields(template: OptionTemplate, values: FormState) {
  return template.fields.filter((field) => isFieldVisible(field, values));
}

export function normalizeTemplateState(
  template: OptionTemplate,
  values: FormState,
): FormState {
  const nextValues = { ...values };

  for (const field of template.fields) {
    const currentValue = nextValues[field.id];
    const visibleChoices = getVisibleChoices(field, nextValues);

    if (field.type === "select" || field.type === "radio") {
      if (
        typeof currentValue === "string" &&
        visibleChoices.some((choice) => choice.value === currentValue)
      ) {
        continue;
      }

      nextValues[field.id] = visibleChoices[0]?.value ?? "";
      continue;
    }

    if (field.type === "checkbox" && Array.isArray(currentValue)) {
      nextValues[field.id] = currentValue.filter((selectedValue) =>
        visibleChoices.some((choice) => choice.value === selectedValue),
      );
    }
  }

  return nextValues;
}

export function buildInitialFormState(template: OptionTemplate): FormState {
  return normalizeTemplateState(
    template,
    template.fields.reduce<FormState>((state, field) => {
    if (field.defaultValue !== undefined) {
      state[field.id] = field.defaultValue;
      return state;
    }

    if (field.type === "checkbox") {
      state[field.id] = [];
      return state;
    }

    if (field.type === "toggle") {
      state[field.id] = false;
      return state;
    }

    if (field.type === "select" || field.type === "radio") {
      state[field.id] = getVisibleChoices(field, state)[0]?.value ?? "";
      return state;
    }

    state[field.id] = "";
    return state;
    }, {}),
  );
}

export function calculateTemplateTotals(
  template: OptionTemplate,
  values: FormState,
) {
  const adjustments: PriceLine[] = [];

  for (const field of getVisibleFields(template, values)) {
    const currentValue = values[field.id];

    if (field.priceAdjustment && hasValue(currentValue)) {
      adjustments.push({
        label: field.priceAdjustment.label ?? field.label,
        amount: resolvePriceAdjustmentAmount(
          field.priceAdjustment,
          template.basePrice,
        ),
      });
    }

    if (
      (field.type === "select" || field.type === "radio") &&
      typeof currentValue === "string"
    ) {
      const selectedChoice = getVisibleChoices(field, values).find(
        (choice) => choice.value === currentValue,
      );

      if (selectedChoice?.priceAdjustment) {
        adjustments.push({
          label: selectedChoice.priceAdjustment.label ?? selectedChoice.label,
          amount: resolvePriceAdjustmentAmount(
            selectedChoice.priceAdjustment,
            template.basePrice,
          ),
        });
      }
    }

    if (field.type === "checkbox" && Array.isArray(currentValue)) {
      for (const selectedValue of currentValue) {
        const selectedChoice = getVisibleChoices(field, values).find(
          (choice) => choice.value === selectedValue,
        );

        if (selectedChoice?.priceAdjustment) {
          adjustments.push({
            label: selectedChoice.priceAdjustment.label ?? selectedChoice.label,
            amount: resolvePriceAdjustmentAmount(
              selectedChoice.priceAdjustment,
              template.basePrice,
            ),
          });
        }
      }
    }
  }

  const total =
    template.basePrice +
    adjustments.reduce((sum, adjustment) => sum + adjustment.amount, 0);

  return {
    basePrice: template.basePrice,
    adjustments,
    total,
  };
}

export function calculateTemplateDelta(template: OptionTemplate, values: FormState) {
  return calculateTemplateTotals(template, values).adjustments.reduce(
    (sum, adjustment) => sum + adjustment.amount,
    0,
  );
}

function hasValidChoiceSelection(field: OptionField, value: FormValue, values: FormState) {
  const visibleChoices = getVisibleChoices(field, values);

  if (field.type === "select" || field.type === "radio") {
    if (typeof value !== "string" || value === "") {
      return true;
    }

    return visibleChoices.some((choice) => choice.value === value);
  }

  if (field.type === "checkbox" && Array.isArray(value)) {
    return value.every((selectedValue) =>
      visibleChoices.some((choice) => choice.value === selectedValue),
    );
  }

  return true;
}

export function validateTemplate(
  template: OptionTemplate,
  values: FormState,
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const field of getVisibleFields(template, values)) {
    const value = values[field.id];
    const validation = field.validation;

    if (!validation) {
      continue;
    }

    if ((field.required || validation.required) && !hasValue(value)) {
      errors[field.id] = "This field is required.";
      continue;
    }

    if (!hasValidChoiceSelection(field, value, values)) {
      errors[field.id] = "Select a valid available option.";
      continue;
    }

    if (typeof value === "string" && value.trim() !== "") {
      if (
        validation.minLength !== undefined &&
        value.trim().length < validation.minLength
      ) {
        errors[field.id] = `Enter at least ${validation.minLength} characters.`;
        continue;
      }

      if (
        validation.maxLength !== undefined &&
        value.trim().length > validation.maxLength
      ) {
        errors[field.id] =
          `Keep this under ${validation.maxLength} characters.`;
        continue;
      }
    }

    const numericValue = normalizeNumber(value);

    if (numericValue !== null) {
      if (
        validation.minValue !== undefined &&
        numericValue < validation.minValue
      ) {
        errors[field.id] = `Use a value of at least ${validation.minValue}.`;
        continue;
      }

      if (
        validation.maxValue !== undefined &&
        numericValue > validation.maxValue
      ) {
        errors[field.id] = `Use a value of ${validation.maxValue} or less.`;
        continue;
      }
    }

    if (Array.isArray(value) && validation.maxFiles !== undefined) {
      if (value.length > validation.maxFiles) {
        errors[field.id] = `Upload up to ${validation.maxFiles} file(s).`;
        continue;
      }

      if (validation.allowedFileTypes?.length) {
        const invalidFile = value.find(
          (fileName) =>
            !validation.allowedFileTypes?.some((allowedType) =>
              fileName.toLowerCase().endsWith(`.${allowedType}`),
            ),
        );

        if (invalidFile) {
          errors[field.id] =
            `Allowed file types: ${validation.allowedFileTypes.join(", ")}.`;
        }
      }
    }
  }

  return errors;
}

export function describeCondition(
  condition: FieldCondition,
  template: OptionTemplate,
) {
  const sourceField = template.fields.find(
    (field) => field.id === condition.fieldId,
  );
  const sourceLabel = sourceField?.label ?? condition.fieldId;

  switch (condition.operator) {
    case "equals":
      return `Show when "${sourceLabel}" equals "${condition.value}".`;
    case "notEquals":
      return `Show when "${sourceLabel}" is not "${condition.value}".`;
    case "includes":
      return `Show when "${sourceLabel}" includes "${condition.value}".`;
    case "truthy":
      return `Show when "${sourceLabel}" is enabled.`;
    case "greaterThan":
      return `Show when "${sourceLabel}" is greater than ${condition.value}.`;
    default:
      return "Conditional rule enabled.";
  }
}

export function summarizeValidation(field: OptionField) {
  const items: string[] = [];

  if (field.required || field.validation?.required) {
    items.push("Required");
  }

  if (field.validation?.minLength !== undefined) {
    items.push(`Min ${field.validation.minLength} chars`);
  }

  if (field.validation?.maxLength !== undefined) {
    items.push(`Max ${field.validation.maxLength} chars`);
  }

  if (field.validation?.minValue !== undefined) {
    items.push(`Min ${field.validation.minValue}`);
  }

  if (field.validation?.maxValue !== undefined) {
    items.push(`Max ${field.validation.maxValue}`);
  }

  if (field.validation?.allowedFileTypes?.length) {
    items.push(field.validation.allowedFileTypes.join(", ").toUpperCase());
  }

  if (field.validation?.maxFiles !== undefined) {
    items.push(`Up to ${field.validation.maxFiles} file(s)`);
  }

  return items;
}

export function getInvalidFieldIds(
  template: OptionTemplate,
  values: FormState,
) {
  return Object.keys(validateTemplate(template, values));
}

export function countLogicRules(template: OptionTemplate) {
  return template.fields.reduce(
    (total, field) =>
      total +
      (field.conditions?.length ?? 0) +
      (field.choices?.reduce(
        (choiceTotal, choice) => choiceTotal + (choice.conditions?.length ?? 0),
        0,
      ) ?? 0),
    0,
  );
}

export function countPricedChoices(template: OptionTemplate) {
  return template.fields.reduce((total, field) => {
    const fieldPriceCount = field.priceAdjustment ? 1 : 0;
    const choicePriceCount =
      field.choices?.filter((choice) => Boolean(choice.priceAdjustment))
        .length ?? 0;

    return total + fieldPriceCount + choicePriceCount;
  }, 0);
}
