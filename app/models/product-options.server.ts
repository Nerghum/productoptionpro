import type {
  DesignPreset,
  OptionField as PrismaOptionField,
  OptionSection as PrismaOptionSection,
  OptionTemplate as PrismaOptionTemplate,
  TemplateAssignment as PrismaTemplateAssignment,
} from "@prisma/client";
import prisma from "../db.server";
import { designPresets, optionTemplates } from "../lib/demo-data";
import type {
  FieldChoice,
  FieldCondition,
  FieldType,
  FormValue,
  OptionTemplate,
  PriceAdjustment,
  StylePreset,
  TemplateAssignment,
  ValidationRule,
} from "../lib/product-options";
import {
  countLogicRules,
  countPricedChoices,
  DEFAULT_STYLE_TOKENS,
} from "../lib/product-options";

const templateInclude = {
  sections: {
    orderBy: { sortOrder: "asc" as const },
  },
  fields: {
    orderBy: { sortOrder: "asc" as const },
  },
  assignments: {
    orderBy: { priority: "asc" as const },
  },
  stylePreset: true,
};

type TemplateRecord = PrismaOptionTemplate & {
  sections: PrismaOptionSection[];
  fields: PrismaOptionField[];
  assignments: PrismaTemplateAssignment[];
  stylePreset: DesignPreset | null;
};

type BuilderSection = {
  dbId: string;
  description: string;
  key: string;
  layout: "single" | "two-column";
  title: string;
};

type BuilderField = {
  choices: FieldChoice[];
  conditions: FieldCondition[];
  dbId: string;
  defaultValue?: FormValue;
  helpText: string;
  inputSuffix: string;
  key: string;
  label: string;
  placeholder: string;
  priceAdjustment?: PriceAdjustment;
  required: boolean;
  sectionKey: string;
  type: FieldType;
  validation?: ValidationRule;
};

type BuilderAssignment = {
  coverageCount: number;
  dbId: string;
  handle: string;
  label: string;
  type: TemplateAssignment["type"];
};

type StorefrontMatchInput = {
  collections: string[];
  productHandle?: string | null;
  productId?: string | null;
  productType?: string | null;
  templateSuffix?: string | null;
};

type TemplateBasicsInput = {
  activeProducts: number;
  averageLift: string;
  basePrice: number;
  category: string;
  completionRate: string;
  currencyCode: string;
  description: string;
  name: string;
  stylePresetId: string | null;
  useCase: string;
};

type SectionInput = {
  description: string;
  layout: "single" | "two-column";
  title: string;
};

type FieldInput = {
  choices: FieldChoice[];
  conditions: FieldCondition[];
  defaultValue?: FormValue;
  helpText: string;
  inputSuffix?: string;
  label: string;
  placeholder?: string;
  priceAdjustment?: PriceAdjustment;
  required: boolean;
  sectionKey: string;
  type: FieldType;
  validation?: ValidationRule;
};

type AssignmentInput = {
  coverageCount: number;
  handle: string;
  label: string;
  type: TemplateAssignment["type"];
};

type PresetInput = {
  description: string;
  labelPosition: StylePreset["labelPosition"];
  layout: StylePreset["layout"];
  mood: string;
  name: string;
  radius: number;
  swatchShape: StylePreset["tokens"]["swatchShape"];
  tokens: Omit<StylePreset["tokens"], "radius" | "swatchShape">;
};

function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseDefaultValue(
  value: string | null | undefined,
): FormValue | undefined {
  if (!value) {
    return undefined;
  }

  try {
    return JSON.parse(value) as FormValue;
  } catch {
    return value;
  }
}

function buildFeaturedHighlights(template: OptionTemplate) {
  const highlights: string[] = [];

  if (template.fields.some((field) => (field.conditions?.length ?? 0) > 0)) {
    highlights.push("Conditional logic");
  }

  if (
    template.fields.some((field) => field.type === "file" || field.type === "image")
  ) {
    highlights.push("File and image uploads");
  }

  if (countPricedChoices(template) > 0) {
    highlights.push("Dynamic pricing");
  }

  if (template.assignments.length > 0) {
    highlights.push("Reusable assignments");
  }

  if (
    template.fields.some((field) =>
      ["number", "date", "color", "textarea"].includes(field.type),
    )
  ) {
    highlights.push("Structured input");
  }

  return highlights.slice(0, 4);
}

function toDomainPreset(record: DesignPreset): StylePreset {
  const settings = {
    ...DEFAULT_STYLE_TOKENS,
    ...safeJsonParse<Partial<StylePreset["tokens"]>>(
      record.settingsConfig,
      DEFAULT_STYLE_TOKENS,
    ),
  };

  return {
    id: record.id,
    name: record.name,
    mood: record.mood ?? "Custom preset",
    description:
      record.description ?? "Merchant-controlled storefront style preset.",
    previewLabel: `${record.name} / ${record.layout ?? "stacked"}`,
    labelPosition:
      record.labelPosition === "inline" ? "inline" : "above",
    layout:
      record.layout === "split" || record.layout === "compact"
        ? record.layout
        : "stacked",
    tokens: {
      accent: settings.accent,
      background: settings.background,
      border: settings.border,
      buttonBackground: settings.buttonBackground,
      buttonStyle:
        settings.buttonStyle === "outline" || settings.buttonStyle === "soft"
          ? settings.buttonStyle
          : "solid",
      buttonText: settings.buttonText,
      checkboxStyle: settings.checkboxStyle === "card" ? "card" : "classic",
      fieldBackground: settings.fieldBackground,
      fieldGap: Number(settings.fieldGap ?? DEFAULT_STYLE_TOKENS.fieldGap),
      fontFamily: settings.fontFamily ?? DEFAULT_STYLE_TOKENS.fontFamily,
      fontSize: Number(settings.fontSize ?? DEFAULT_STYLE_TOKENS.fontSize),
      inputHeight: Number(
        settings.inputHeight ?? DEFAULT_STYLE_TOKENS.inputHeight,
      ),
      radius: Number(settings.radius ?? 20),
      sectionPadding: Number(
        settings.sectionPadding ?? DEFAULT_STYLE_TOKENS.sectionPadding,
      ),
      subtleText: settings.subtleText,
      surface: settings.surface,
      borderStyle:
        settings.borderStyle === "dashed" || settings.borderStyle === "double"
          ? settings.borderStyle
          : "solid",
      borderWidth: Number(
        settings.borderWidth ?? DEFAULT_STYLE_TOKENS.borderWidth,
      ),
      swatchShape:
        settings.swatchShape === "rounded-square"
          ? "rounded-square"
          : "circle",
      text: settings.text,
    },
  };
}

function toDomainTemplate(record: TemplateRecord): OptionTemplate {
  const template: OptionTemplate = {
    id: record.id,
    slug: record.handle,
    name: record.name,
    summary: record.description,
    category: record.category ?? "Custom template",
    useCase: record.useCase ?? "Reusable option set",
    basePrice: record.basePrice,
    currencyCode: record.currencyCode,
    stylePresetId: record.stylePresetId ?? "",
    sections: record.sections.map((section) => ({
      id: section.key,
      title: section.title,
      description: section.description ?? "",
      layout: section.layout === "two-column" ? "two-column" : "single",
    })),
    fields: record.fields.map((field) => ({
      id: field.key,
      key: field.key,
      type: field.type as FieldType,
      label: field.label,
      helpText: field.helpText ?? "",
      placeholder: field.placeholder ?? undefined,
      sectionId: field.sectionKey,
      required: field.isRequired,
      defaultValue: parseDefaultValue(field.defaultValue),
      inputSuffix: field.inputSuffix ?? undefined,
      choices: safeJsonParse<FieldChoice[] | undefined>(
        field.choiceConfig,
        undefined,
      ),
      conditions: safeJsonParse<FieldCondition[] | undefined>(
        field.conditionConfig,
        undefined,
      ),
      validation: safeJsonParse<ValidationRule | undefined>(
        field.validationConfig,
        undefined,
      ),
      priceAdjustment: safeJsonParse<PriceAdjustment | undefined>(
        field.pricingConfig,
        undefined,
      ),
    })),
    assignments: record.assignments.map((assignment) => ({
      id: assignment.id,
      type: assignment.targetType as TemplateAssignment["type"],
      label: assignment.targetLabel,
      handle: assignment.targetHandle,
      coverageCount: assignment.coverageCount,
    })),
    featuredHighlights: [],
    metrics: {
      activeProducts: record.activeProducts,
      completionRate: record.completionRate ?? "N/A",
      averageLift: record.averageLift ?? "N/A",
    },
  };

  template.featuredHighlights = buildFeaturedHighlights(template);
  return template;
}

async function buildUniqueTemplateHandle(
  shopDomain: string,
  source: string,
  excludeId?: string,
) {
  const base = slugify(source) || "untitled-template";
  let suffix = 0;
  let handle = base;

  while (true) {
    const existing = await prisma.optionTemplate.findFirst({
      where: {
        shopDomain,
        handle,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (!existing) {
      return handle;
    }

    suffix += 1;
    handle = `${base}-${suffix}`;
  }
}

async function buildUniquePresetHandle(
  shopDomain: string,
  source: string,
  excludeId?: string,
) {
  const base = slugify(source) || "custom-preset";
  let suffix = 0;
  let handle = base;

  while (true) {
    const existing = await prisma.designPreset.findFirst({
      where: {
        shopDomain,
        handle,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (!existing) {
      return handle;
    }

    suffix += 1;
    handle = `${base}-${suffix}`;
  }
}

async function buildUniqueSectionKey(templateId: string) {
  let suffix = 1;

  while (true) {
    const key = `section-${suffix}`;
    const existing = await prisma.optionSection.findFirst({
      where: { templateId, key },
      select: { id: true },
    });

    if (!existing) {
      return key;
    }

    suffix += 1;
  }
}

async function buildUniqueFieldKey(templateId: string, source: string) {
  const base = slugify(source) || "field";
  let suffix = 0;
  let key = base;

  while (true) {
    const existing = await prisma.optionField.findFirst({
      where: { templateId, key },
      select: { id: true },
    });

    if (!existing) {
      return key;
    }

    suffix += 1;
    key = `${base}-${suffix}`;
  }
}

async function getTemplateRecord(shopDomain: string, handle: string) {
  return (await prisma.optionTemplate.findFirst({
    where: { shopDomain, handle },
    include: templateInclude,
  })) as TemplateRecord | null;
}

async function syncDeletedFieldConditions(templateId: string, removedKey: string) {
  const fields = await prisma.optionField.findMany({
    where: {
      templateId,
      conditionConfig: {
        not: null,
      },
    },
    select: {
      conditionConfig: true,
      id: true,
    },
  });

  await Promise.all(
    fields.map(async (field) => {
      const nextConditions = safeJsonParse<FieldCondition[]>(
        field.conditionConfig,
        [],
      ).filter((condition) => condition.fieldId !== removedKey);

      await prisma.optionField.update({
        where: { id: field.id },
        data: {
          conditionConfig: nextConditions.length
            ? JSON.stringify(nextConditions)
            : null,
        },
      });
    }),
  );
}

export async function ensureShopSeeded(shopDomain: string) {
  const templateCount = await prisma.optionTemplate.count({
    where: { shopDomain },
  });

  if (templateCount > 0) {
    return;
  }

  await prisma.$transaction(async (transaction) => {
    const presetIdMap = new Map<string, string>();

    for (const preset of designPresets) {
      const createdPreset = await transaction.designPreset.create({
        data: {
          shopDomain,
          name: preset.name,
          handle: preset.id,
          description: preset.description,
          mood: preset.mood,
          layout: preset.layout,
          labelPosition: preset.labelPosition,
          settingsConfig: JSON.stringify(preset.tokens),
          isDefault: preset.id === "clean-grid",
        },
      });

      presetIdMap.set(preset.id, createdPreset.id);
    }

    for (const template of optionTemplates) {
      const createdTemplate = await transaction.optionTemplate.create({
        data: {
          shopDomain,
          name: template.name,
          handle: template.slug,
          description: template.summary,
          category: template.category,
          useCase: template.useCase,
          status: "active",
          basePrice: template.basePrice,
          currencyCode: template.currencyCode,
          activeProducts: template.metrics.activeProducts,
          completionRate: template.metrics.completionRate,
          averageLift: template.metrics.averageLift,
          stylePresetId: presetIdMap.get(template.stylePresetId) ?? null,
        },
      });

      await transaction.optionSection.createMany({
        data: template.sections.map((section, index) => ({
          templateId: createdTemplate.id,
          key: section.id,
          title: section.title,
          description: section.description,
          layout: section.layout,
          sortOrder: index,
        })),
      });

      await transaction.optionField.createMany({
        data: template.fields.map((field, index) => ({
          templateId: createdTemplate.id,
          sectionKey: field.sectionId,
          key: field.key,
          type: field.type,
          label: field.label,
          helpText: field.helpText,
          placeholder: field.placeholder ?? null,
          defaultValue:
            field.defaultValue === undefined
              ? null
              : JSON.stringify(field.defaultValue),
          inputSuffix: field.inputSuffix ?? null,
          isRequired: field.required ?? false,
          sortOrder: index,
          validationConfig: field.validation
            ? JSON.stringify(field.validation)
            : null,
          conditionConfig: field.conditions
            ? JSON.stringify(field.conditions)
            : null,
          pricingConfig: field.priceAdjustment
            ? JSON.stringify(field.priceAdjustment)
            : null,
          choiceConfig: field.choices ? JSON.stringify(field.choices) : null,
        })),
      });

      await transaction.templateAssignment.createMany({
        data: template.assignments.map((assignment, index) => ({
          templateId: createdTemplate.id,
          targetType: assignment.type,
          targetLabel: assignment.label,
          targetHandle: assignment.handle,
          coverageCount: assignment.coverageCount,
          priority: index,
        })),
      });
    }
  });
}

function demoDataSeedingEnabled() {
  return process.env.APP_ENABLE_DEMO_DATA === "true";
}

async function maybeSeedShopDemoContent(shopDomain: string) {
  if (!demoDataSeedingEnabled()) {
    return;
  }

  await ensureShopSeeded(shopDomain);
}

export async function getDashboardData(shopDomain: string) {
  await maybeSeedShopDemoContent(shopDomain);

  const records = (await prisma.optionTemplate.findMany({
    where: { shopDomain },
    include: templateInclude,
    orderBy: { updatedAt: "desc" },
  })) as TemplateRecord[];
  const presets = await prisma.designPreset.findMany({
    where: { shopDomain },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });

  const templates = records.map((record) => {
    const template = toDomainTemplate(record);
    return {
      ...template,
      logicRuleCount: countLogicRules(template),
      pricedChoiceCount: countPricedChoices(template),
    };
  });

  return {
    presets: presets.map(toDomainPreset),
    stats: {
      assignmentCount: templates.reduce(
        (sum, template) => sum + template.assignments.length,
        0,
      ),
      fieldCount: templates.reduce(
        (sum, template) => sum + template.fields.length,
        0,
      ),
      logicRuleCount: templates.reduce(
        (sum, template) => sum + template.logicRuleCount,
        0,
      ),
      templateCount: templates.length,
    },
    templates,
  };
}

export async function getTemplates(shopDomain: string) {
  await maybeSeedShopDemoContent(shopDomain);

  const records = (await prisma.optionTemplate.findMany({
    where: { shopDomain },
    include: templateInclude,
    orderBy: { updatedAt: "desc" },
  })) as TemplateRecord[];

  return records.map((record) => {
    const template = toDomainTemplate(record);
    return {
      ...template,
      logicRuleCount: countLogicRules(template),
      pricedChoiceCount: countPricedChoices(template),
    };
  });
}

export async function getTemplate(shopDomain: string, handle: string) {
  await maybeSeedShopDemoContent(shopDomain);

  const record = await getTemplateRecord(shopDomain, handle);
  if (!record) {
    return null;
  }

  return {
    builder: {
      assignments: record.assignments.map((assignment) => ({
        coverageCount: assignment.coverageCount,
        dbId: assignment.id,
        handle: assignment.targetHandle,
        label: assignment.targetLabel,
        type: assignment.targetType as TemplateAssignment["type"],
      })) satisfies BuilderAssignment[],
      fields: record.fields.map((field) => ({
        choices: safeJsonParse<FieldChoice[]>(field.choiceConfig, []),
        conditions: safeJsonParse<FieldCondition[]>(field.conditionConfig, []),
        dbId: field.id,
        defaultValue: parseDefaultValue(field.defaultValue),
        helpText: field.helpText ?? "",
        inputSuffix: field.inputSuffix ?? "",
        key: field.key,
        label: field.label,
        placeholder: field.placeholder ?? "",
        priceAdjustment: safeJsonParse<PriceAdjustment | undefined>(
          field.pricingConfig,
          undefined,
        ),
        required: field.isRequired,
        sectionKey: field.sectionKey,
        type: field.type as FieldType,
        validation: safeJsonParse<ValidationRule | undefined>(
          field.validationConfig,
          undefined,
        ),
      })) satisfies BuilderField[],
      sections: record.sections.map((section) => ({
        dbId: section.id,
        description: section.description ?? "",
        key: section.key,
        layout: section.layout === "two-column" ? "two-column" : "single",
        title: section.title,
      })) satisfies BuilderSection[],
      templateId: record.id,
    },
    preset: record.stylePreset ? toDomainPreset(record.stylePreset) : null,
    template: toDomainTemplate(record),
    templateId: record.id,
  };
}

export async function getPresets(shopDomain: string) {
  await maybeSeedShopDemoContent(shopDomain);

  const presets = await prisma.designPreset.findMany({
    where: { shopDomain },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });

  return presets.map(toDomainPreset);
}

export async function createTemplate(shopDomain: string) {
  await maybeSeedShopDemoContent(shopDomain);

  const defaultPreset = await prisma.designPreset.findFirst({
    where: { shopDomain },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select: { id: true },
  });

  const handle = await buildUniqueTemplateHandle(shopDomain, "new-template");

  const template = await prisma.optionTemplate.create({
    data: {
      shopDomain,
      name: "New Template",
      handle,
      description: "Describe the storefront use case for this template.",
      category: "Custom configuration",
      useCase: "Reusable option set",
      status: "active",
      basePrice: 0,
      currencyCode: "USD",
      activeProducts: 0,
      completionRate: "0%",
      averageLift: "N/A",
      stylePresetId: defaultPreset?.id ?? null,
      sections: {
        create: {
          key: "options",
          title: "Options",
          description: "Primary configuration inputs.",
          layout: "single",
          sortOrder: 0,
        },
      },
    },
    select: { handle: true },
  });

  return template.handle;
}

export async function updateTemplateBasics(
  shopDomain: string,
  templateId: string,
  input: TemplateBasicsInput,
) {
  const handle = await buildUniqueTemplateHandle(shopDomain, input.name, templateId);

  await prisma.optionTemplate.update({
    where: { id: templateId },
    data: {
      activeProducts: input.activeProducts,
      averageLift: input.averageLift,
      basePrice: input.basePrice,
      category: input.category,
      completionRate: input.completionRate,
      currencyCode: input.currencyCode,
      description: input.description,
      handle,
      name: input.name,
      stylePresetId: input.stylePresetId,
      useCase: input.useCase,
    },
  });

  return handle;
}

export async function deleteTemplate(templateId: string) {
  await prisma.optionTemplate.delete({
    where: { id: templateId },
  });
}

export async function createSection(templateId: string) {
  const sectionCount = await prisma.optionSection.count({
    where: { templateId },
  });

  await prisma.optionSection.create({
    data: {
      templateId,
      key: await buildUniqueSectionKey(templateId),
      title: `Section ${sectionCount + 1}`,
      description: "Describe what this group collects.",
      layout: "single",
      sortOrder: sectionCount,
    },
  });
}

export async function updateSection(sectionId: string, input: SectionInput) {
  await prisma.optionSection.update({
    where: { id: sectionId },
    data: {
      description: input.description,
      layout: input.layout,
      title: input.title,
    },
  });
}

export async function deleteSection(sectionId: string) {
  const section = await prisma.optionSection.findUnique({
    where: { id: sectionId },
    select: {
      key: true,
      templateId: true,
    },
  });

  if (!section) {
    return;
  }

  const removedFields = await prisma.optionField.findMany({
    where: {
      sectionKey: section.key,
      templateId: section.templateId,
    },
    select: {
      key: true,
    },
  });

  await prisma.$transaction([
    prisma.optionField.deleteMany({
      where: {
        sectionKey: section.key,
        templateId: section.templateId,
      },
    }),
    prisma.optionSection.delete({
      where: { id: sectionId },
    }),
  ]);

  await Promise.all(
    removedFields.map((field) =>
      syncDeletedFieldConditions(section.templateId, field.key),
    ),
  );
}

export async function createField(
  templateId: string,
  sectionKey: string,
  type: FieldType,
  label: string,
) {
  const sortOrder = await prisma.optionField.count({
    where: { templateId },
  });

  await prisma.optionField.create({
    data: {
      templateId,
      sectionKey,
      key: await buildUniqueFieldKey(templateId, label),
      type,
      label,
      helpText: "Explain what the shopper should provide.",
      placeholder: type === "text" || type === "textarea" ? label : null,
      defaultValue:
        type === "toggle"
          ? JSON.stringify(false)
          : type === "checkbox"
            ? JSON.stringify([])
            : null,
      isRequired: false,
      sortOrder,
    },
  });
}

export async function updateField(fieldId: string, input: FieldInput) {
  await prisma.optionField.update({
    where: { id: fieldId },
    data: {
      choiceConfig: input.choices.length ? JSON.stringify(input.choices) : null,
      conditionConfig: input.conditions.length
        ? JSON.stringify(input.conditions)
        : null,
      defaultValue:
        input.defaultValue === undefined
          ? null
          : JSON.stringify(input.defaultValue),
      helpText: input.helpText,
      inputSuffix: input.inputSuffix ?? null,
      isRequired: input.required,
      label: input.label,
      placeholder: input.placeholder ?? null,
      pricingConfig: input.priceAdjustment
        ? JSON.stringify(input.priceAdjustment)
        : null,
      sectionKey: input.sectionKey,
      type: input.type,
      validationConfig: input.validation
        ? JSON.stringify(input.validation)
        : null,
    },
  });
}

export async function deleteField(fieldId: string) {
  const field = await prisma.optionField.findUnique({
    where: { id: fieldId },
    select: {
      key: true,
      templateId: true,
    },
  });

  if (!field) {
    return;
  }

  await prisma.optionField.delete({
    where: { id: fieldId },
  });

  await syncDeletedFieldConditions(field.templateId, field.key);
}

export async function createAssignment(
  templateId: string,
  input: AssignmentInput,
) {
  const priority = await prisma.templateAssignment.count({
    where: { templateId },
  });

  await prisma.templateAssignment.create({
    data: {
      coverageCount: input.coverageCount,
      priority,
      targetHandle: input.handle,
      targetLabel: input.label,
      targetType: input.type,
      templateId,
    },
  });
}

export async function updateAssignment(
  assignmentId: string,
  input: AssignmentInput,
) {
  await prisma.templateAssignment.update({
    where: { id: assignmentId },
    data: {
      coverageCount: input.coverageCount,
      targetHandle: input.handle,
      targetLabel: input.label,
      targetType: input.type,
    },
  });
}

export async function deleteAssignment(assignmentId: string) {
  await prisma.templateAssignment.delete({
    where: { id: assignmentId },
  });
}

export async function createPreset(shopDomain: string) {
  const handle = await buildUniquePresetHandle(shopDomain, "custom-preset");

  await prisma.designPreset.create({
    data: {
      shopDomain,
      name: "Custom Preset",
      handle,
      description: "Merchant-created storefront style preset.",
      mood: "Brand match",
      layout: "stacked",
      labelPosition: "above",
      settingsConfig: JSON.stringify({
        ...DEFAULT_STYLE_TOKENS,
      }),
      isDefault: false,
    },
  });
}

export async function updatePreset(
  shopDomain: string,
  presetId: string,
  input: PresetInput,
) {
  const handle = await buildUniquePresetHandle(shopDomain, input.name, presetId);

  await prisma.designPreset.update({
    where: { id: presetId },
    data: {
      description: input.description,
      handle,
      labelPosition: input.labelPosition,
      layout: input.layout,
      mood: input.mood,
      name: input.name,
      settingsConfig: JSON.stringify({
        ...input.tokens,
        radius: input.radius,
        swatchShape: input.swatchShape,
      }),
    },
  });
}

function assignmentScore(
  assignment: TemplateAssignment,
  criteria: StorefrontMatchInput,
) {
  const normalizedHandle = assignment.handle.toLowerCase();

  if (assignment.type === "product") {
    if (
      criteria.productHandle?.toLowerCase() === normalizedHandle ||
      criteria.productId === normalizedHandle ||
      criteria.productId?.endsWith(`/${assignment.handle}`) ||
      criteria.productId === assignment.label
    ) {
      return 100;
    }
  }

  if (
    assignment.type === "collection" &&
    criteria.collections.map((item) => item.toLowerCase()).includes(normalizedHandle)
  ) {
    return 90;
  }

  if (
    assignment.type === "product_type" &&
    criteria.productType?.toLowerCase() === normalizedHandle
  ) {
    return 80;
  }

  if (assignment.type === "template") {
    const candidates = [
      criteria.templateSuffix,
      criteria.templateSuffix ? `product.${criteria.templateSuffix}` : null,
    ].filter(Boolean);

    if (
      candidates.some((candidate) => candidate?.toLowerCase() === normalizedHandle)
    ) {
      return 70;
    }
  }

  return 0;
}

export async function resolveTemplateForStorefront(
  shopDomain: string,
  criteria: StorefrontMatchInput,
) {
  await maybeSeedShopDemoContent(shopDomain);

  const records = (await prisma.optionTemplate.findMany({
    where: {
      shopDomain,
      status: "active",
    },
    include: templateInclude,
  })) as TemplateRecord[];

  let bestMatch:
    | {
        preset: StylePreset | null;
        score: number;
        template: OptionTemplate;
      }
    | null = null;

  for (const record of records) {
    const template = toDomainTemplate(record);
    const score = Math.max(
      ...template.assignments.map((assignment) => assignmentScore(assignment, criteria)),
      template.assignments.length === 0 ? 10 : 0,
    );

    if (!bestMatch || score > bestMatch.score) {
      bestMatch = {
        preset: record.stylePreset ? toDomainPreset(record.stylePreset) : null,
        score,
        template,
      };
    }
  }

  if (!bestMatch || bestMatch.score <= 0) {
    return null;
  }

  return {
    preset: bestMatch.preset,
    template: bestMatch.template,
  };
}
