import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const shopDomain =
  process.env.SHOP_DOMAIN?.trim() || "demo-shop.myshopify.com";

const presets = [
  {
    id: "clean-grid",
    name: "Clean Grid",
    description: "Minimal retail product-option layout.",
    mood: "Minimal retail",
    layout: "stacked",
    labelPosition: "above",
    settings: {
      background: "#f5f7fb",
      surface: "#ffffff",
      accent: "#1457ff",
      border: "#d9e1f2",
    },
  },
  {
    id: "premium-canvas",
    name: "Premium Canvas",
    description: "A richer visual layout for premium customization flows.",
    mood: "Branded visual",
    layout: "split",
    labelPosition: "above",
    settings: {
      background: "#fdf6f0",
      surface: "#fffdf8",
      accent: "#c96d2d",
      border: "#edd7c7",
    },
  },
  {
    id: "industrial-compact",
    name: "Industrial Compact",
    description: "Dense, contrast-led UI for B2B specification forms.",
    mood: "B2B utility",
    layout: "compact",
    labelPosition: "inline",
    settings: {
      background: "#eef2ed",
      surface: "#ffffff",
      accent: "#2d6a4f",
      border: "#cfdbcf",
    },
  },
];

const templates = [
  {
    slug: "business-card-studio",
    name: "Business Card Studio",
    description:
      "Print-oriented configuration flow for stock, finish, artwork, and gift extras.",
    category: "Print and personalized retail",
    useCase: "Business cards and branded inserts",
    basePrice: 59,
    currencyCode: "USD",
    activeProducts: 18,
    completionRate: "92%",
    averageLift: "+14% AOV",
    stylePresetId: "clean-grid",
    sections: [
      {
        key: "card-basics",
        title: "Card Basics",
        description: "Core print options.",
        layout: "two-column",
      },
      {
        key: "card-personalization",
        title: "Personalization",
        description: "Conditional artwork inputs.",
        layout: "single",
      },
    ],
    fields: [
      {
        key: "paper_stock",
        sectionKey: "card-basics",
        type: "select",
        label: "Paper stock",
        helpText: "Choice-based pricing",
        defaultValue: "premium-silk",
        choiceConfig: [
          { label: "Standard Matte", value: "standard-matte" },
          {
            label: "Premium Silk",
            value: "premium-silk",
            priceAdjustment: { amount: 14, label: "Premium silk stock" },
          },
        ],
      },
      {
        key: "add_custom_print",
        sectionKey: "card-personalization",
        type: "toggle",
        label: "Add custom print",
        helpText: "Reveal artwork fields",
        defaultValue: true,
        pricingConfig: { amount: 12, label: "Custom print setup" },
      },
      {
        key: "logo_upload",
        sectionKey: "card-personalization",
        type: "image",
        label: "Logo upload",
        helpText: "Artwork file intake",
        validationConfig: {
          required: true,
          allowedFileTypes: ["png", "jpg", "jpeg", "svg"],
          maxFiles: 1,
        },
        conditionConfig: [
          { fieldId: "add_custom_print", operator: "equals", value: true },
        ],
      },
    ],
    assignments: [
      {
        targetType: "template",
        targetLabel: "product.business-card",
        targetHandle: "product.business-card",
        coverageCount: 9,
      },
      {
        targetType: "collection",
        targetLabel: "Business Cards",
        targetHandle: "business-cards",
        coverageCount: 6,
      },
    ],
  },
  {
    slug: "event-flyer-builder",
    name: "Event Flyer Builder",
    description:
      "Marketing collateral flow for size, artwork intake, and production speed.",
    category: "Marketing collateral",
    useCase: "Flyers and menus",
    basePrice: 34,
    currencyCode: "USD",
    activeProducts: 26,
    completionRate: "88%",
    averageLift: "+11% AOV",
    stylePresetId: "premium-canvas",
    sections: [
      {
        key: "flyer-format",
        title: "Format and Quantity",
        description: "Primary print setup.",
        layout: "two-column",
      },
      {
        key: "flyer-artwork",
        title: "Artwork Intake",
        description: "Upload and campaign notes.",
        layout: "single",
      },
    ],
    fields: [
      {
        key: "size",
        sectionKey: "flyer-format",
        type: "select",
        label: "Flyer size",
        helpText: "Format pricing control",
        defaultValue: "a4",
        choiceConfig: [
          { label: "A5", value: "a5" },
          {
            label: "A4",
            value: "a4",
            priceAdjustment: { amount: 8, label: "A4 format" },
          },
          {
            label: "A3",
            value: "a3",
            priceAdjustment: { amount: 19, label: "A3 format" },
          },
        ],
      },
      {
        key: "artwork_upload",
        sectionKey: "flyer-artwork",
        type: "file",
        label: "Artwork upload",
        helpText: "Print-ready files",
        validationConfig: {
          required: true,
          allowedFileTypes: ["pdf", "ai", "psd"],
          maxFiles: 3,
        },
      },
      {
        key: "rush_turnaround",
        sectionKey: "flyer-artwork",
        type: "toggle",
        label: "Rush turnaround",
        helpText: "Dynamic production surcharge",
        defaultValue: false,
        pricingConfig: { amount: 25, label: "Rush turnaround" },
      },
    ],
    assignments: [
      {
        targetType: "collection",
        targetLabel: "Flyers",
        targetHandle: "flyers",
        coverageCount: 12,
      },
      {
        targetType: "template",
        targetLabel: "product.campaign-print",
        targetHandle: "product.campaign-print",
        coverageCount: 13,
      },
    ],
  },
  {
    slug: "industrial-signage-kit",
    name: "Industrial Signage Kit",
    description:
      "Measurement-heavy B2B template with technical uploads and fabrication logic.",
    category: "Industrial and B2B",
    useCase: "Safety boards and signage",
    basePrice: 128,
    currencyCode: "USD",
    activeProducts: 11,
    completionRate: "95%",
    averageLift: "+18% AOV",
    stylePresetId: "industrial-compact",
    sections: [
      {
        key: "signage-setup",
        title: "Board Setup",
        description: "Dimensions and substrate.",
        layout: "two-column",
      },
      {
        key: "signage-production",
        title: "Production Rules",
        description: "Conditional fabrication settings.",
        layout: "single",
      },
    ],
    fields: [
      {
        key: "board_material",
        sectionKey: "signage-setup",
        type: "select",
        label: "Material",
        helpText: "Material price selection",
        defaultValue: "acp",
        choiceConfig: [
          { label: "Aluminum", value: "aluminum" },
          {
            label: "ACP",
            value: "acp",
            priceAdjustment: { amount: 18, label: "ACP material" },
          },
          {
            label: "Acrylic",
            value: "acrylic",
            priceAdjustment: { amount: 29, label: "Acrylic material" },
          },
        ],
      },
      {
        key: "add_cutouts",
        sectionKey: "signage-production",
        type: "toggle",
        label: "Add custom cutouts",
        helpText: "Reveal CAD upload",
        defaultValue: false,
        pricingConfig: { amount: 35, label: "Custom cutouts" },
      },
      {
        key: "cutout_reference",
        sectionKey: "signage-production",
        type: "file",
        label: "Cutout reference file",
        helpText: "DXF, SVG, or PDF",
        validationConfig: {
          required: true,
          allowedFileTypes: ["pdf", "svg", "dxf"],
          maxFiles: 2,
        },
        conditionConfig: [
          { fieldId: "add_cutouts", operator: "equals", value: true },
        ],
      },
    ],
    assignments: [
      {
        targetType: "product_type",
        targetLabel: "Industrial Signage",
        targetHandle: "industrial-signage",
        coverageCount: 5,
      },
      {
        targetType: "collection",
        targetLabel: "Safety Boards",
        targetHandle: "safety-boards",
        coverageCount: 4,
      },
    ],
  },
];

async function main() {
  const existingTemplates = await prisma.optionTemplate.findMany({
    where: { shopDomain },
    select: { id: true },
  });
  const templateIds = existingTemplates.map((template) => template.id);

  await prisma.templateAssignment.deleteMany({
    where: {
      templateId: {
        in: templateIds,
      },
    },
  });
  await prisma.optionField.deleteMany({
    where: {
      templateId: {
        in: templateIds,
      },
    },
  });
  await prisma.optionSection.deleteMany({
    where: {
      templateId: {
        in: templateIds,
      },
    },
  });
  await prisma.optionTemplate.deleteMany({
    where: { shopDomain },
  });
  await prisma.designPreset.deleteMany({
    where: { shopDomain },
  });

  console.log(`Seeding demo data for ${shopDomain}`);

  const presetMap = new Map();

  for (const preset of presets) {
    const createdPreset = await prisma.designPreset.create({
      data: {
        shopDomain,
        name: preset.name,
        handle: preset.id,
        description: preset.description,
        mood: preset.mood,
        layout: preset.layout,
        labelPosition: preset.labelPosition,
        settingsConfig: JSON.stringify(preset.settings),
        isDefault: preset.id === "clean-grid",
      },
    });

    presetMap.set(preset.id, createdPreset.id);
  }

  for (const template of templates) {
    const createdTemplate = await prisma.optionTemplate.create({
      data: {
        shopDomain,
        name: template.name,
        handle: template.slug,
        description: template.description,
        category: template.category,
        useCase: template.useCase,
        status: "active",
        basePrice: template.basePrice,
        currencyCode: template.currencyCode,
        activeProducts: template.activeProducts,
        completionRate: template.completionRate,
        averageLift: template.averageLift,
        stylePresetId: presetMap.get(template.stylePresetId),
      },
    });

    await prisma.optionSection.createMany({
      data: template.sections.map((section, index) => ({
        templateId: createdTemplate.id,
        key: section.key,
        title: section.title,
        description: section.description,
        layout: section.layout,
        sortOrder: index,
      })),
    });

    await prisma.optionField.createMany({
      data: template.fields.map((field, index) => ({
        templateId: createdTemplate.id,
        sectionKey: field.sectionKey,
        key: field.key,
        type: field.type,
        label: field.label,
        helpText: field.helpText,
        defaultValue:
          field.defaultValue === undefined
            ? null
            : JSON.stringify(field.defaultValue),
        isRequired: field.validationConfig?.required ?? false,
        sortOrder: index,
        validationConfig: field.validationConfig
          ? JSON.stringify(field.validationConfig)
          : null,
        conditionConfig: field.conditionConfig
          ? JSON.stringify(field.conditionConfig)
          : null,
        pricingConfig: field.pricingConfig
          ? JSON.stringify(field.pricingConfig)
          : null,
        choiceConfig: field.choiceConfig
          ? JSON.stringify(field.choiceConfig)
          : null,
      })),
    });

    await prisma.templateAssignment.createMany({
      data: template.assignments.map((assignment, index) => ({
        templateId: createdTemplate.id,
        targetType: assignment.targetType,
        targetLabel: assignment.targetLabel,
        targetHandle: assignment.targetHandle,
        coverageCount: assignment.coverageCount,
        priority: index,
      })),
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
