import type { OptionTemplate, StylePreset } from "./product-options";
import { countLogicRules, countPricedChoices } from "./product-options";

export const designPresets: StylePreset[] = [
  {
    id: "clean-grid",
    name: "Clean Grid",
    mood: "Minimal retail",
    description:
      "Balanced spacing, straightforward labels, and clean control styling for day-to-day product personalization.",
    previewLabel: "Modern / day",
    labelPosition: "above",
    layout: "stacked",
    tokens: {
      background: "#f5f7fb",
      surface: "#ffffff",
      accent: "#1457ff",
      border: "#d9e1f2",
      borderStyle: "solid",
      borderWidth: 1,
      text: "#172033",
      subtleText: "#5b6780",
      buttonBackground: "#172033",
      buttonStyle: "solid",
      buttonText: "#ffffff",
      checkboxStyle: "classic",
      radius: 20,
      fieldBackground: "#ffffff",
      fieldGap: 16,
      fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
      fontSize: 15,
      inputHeight: 48,
      sectionPadding: 20,
      swatchShape: "circle",
    },
  },
  {
    id: "premium-canvas",
    name: "Premium Canvas",
    mood: "Branded visual",
    description:
      "A richer surface with warmer accents for luxury, gifting, and high-touch customization flows.",
    previewLabel: "Premium / visual",
    labelPosition: "above",
    layout: "split",
    tokens: {
      background: "#fdf6f0",
      surface: "#fffdf8",
      accent: "#c96d2d",
      border: "#edd7c7",
      borderStyle: "solid",
      borderWidth: 1,
      text: "#302115",
      subtleText: "#7b6658",
      buttonBackground: "#302115",
      buttonStyle: "soft",
      buttonText: "#fff7f1",
      checkboxStyle: "card",
      radius: 24,
      fieldBackground: "#ffffff",
      fieldGap: 18,
      fontFamily: "\"Avenir Next\", ui-sans-serif, system-ui, sans-serif",
      fontSize: 16,
      inputHeight: 50,
      sectionPadding: 22,
      swatchShape: "rounded-square",
    },
  },
  {
    id: "industrial-compact",
    name: "Industrial Compact",
    mood: "B2B utility",
    description:
      "Dense inputs, stronger contrast, and compact spacing for technical and specification-heavy products.",
    previewLabel: "B2B / compact",
    labelPosition: "inline",
    layout: "compact",
    tokens: {
      background: "#eef2ed",
      surface: "#ffffff",
      accent: "#2d6a4f",
      border: "#cfdbcf",
      borderStyle: "solid",
      borderWidth: 1,
      text: "#17211d",
      subtleText: "#58645f",
      buttonBackground: "#17211d",
      buttonStyle: "outline",
      buttonText: "#f7faf8",
      checkboxStyle: "classic",
      radius: 14,
      fieldBackground: "#fbfcfb",
      fieldGap: 14,
      fontFamily: "\"IBM Plex Sans\", ui-sans-serif, system-ui, sans-serif",
      fontSize: 14,
      inputHeight: 44,
      sectionPadding: 18,
      swatchShape: "rounded-square",
    },
  },
];

export const optionTemplates: OptionTemplate[] = [
  {
    id: "template-business-cards",
    slug: "business-card-studio",
    name: "Business Card Studio",
    summary:
      "Reusable product form for print stores that need stock selection, premium finishes, artwork uploads, and gift-ready extras.",
    category: "Print and personalized retail",
    useCase:
      "Business cards, thank-you cards, appointment cards, and branded inserts",
    basePrice: 59,
    currencyCode: "USD",
    stylePresetId: "clean-grid",
    featuredHighlights: [
      "Conditional personalization fields",
      "File and image upload gating",
      "Choice-based price adjustments",
    ],
    metrics: {
      activeProducts: 18,
      completionRate: "92%",
      averageLift: "+14% AOV",
    },
    assignments: [
      {
        id: "assign-business-card-template",
        type: "template",
        label: "product.business-card",
        handle: "product.business-card",
        coverageCount: 9,
      },
      {
        id: "assign-business-card-collection",
        type: "collection",
        label: "Business Cards",
        handle: "business-cards",
        coverageCount: 6,
      },
      {
        id: "assign-business-card-type",
        type: "product_type",
        label: "Printed Card",
        handle: "printed-card",
        coverageCount: 3,
      },
    ],
    sections: [
      {
        id: "card-basics",
        title: "Card Basics",
        description:
          "Core production options that establish the standard configuration.",
        layout: "two-column",
      },
      {
        id: "card-personalization",
        title: "Personalization",
        description:
          "Collect custom text and artwork only when shoppers opt in to custom print.",
        layout: "single",
      },
      {
        id: "card-extras",
        title: "Packaging and Extras",
        description:
          "Let customers add presentation details without cluttering the main form.",
        layout: "single",
      },
    ],
    fields: [
      {
        id: "quantity",
        key: "quantity",
        type: "number",
        label: "Quantity",
        helpText:
          "Collect print volume while validating a sensible order range.",
        sectionId: "card-basics",
        required: true,
        defaultValue: 500,
        validation: {
          required: true,
          minValue: 100,
          maxValue: 5000,
        },
      },
      {
        id: "paper_stock",
        key: "paper_stock",
        type: "select",
        label: "Paper stock",
        helpText:
          "Present merchant-defined stock choices with pricing logic attached to each option.",
        sectionId: "card-basics",
        defaultValue: "premium-silk",
        choices: [
          {
            id: "stock-standard",
            label: "Standard Matte",
            value: "standard-matte",
          },
          {
            id: "stock-premium",
            label: "Premium Silk",
            value: "premium-silk",
            priceAdjustment: {
              amount: 14,
              label: "Premium silk stock",
            },
          },
          {
            id: "stock-kraft",
            label: "Kraft Recycled",
            value: "kraft-recycled",
            priceAdjustment: {
              amount: 9,
              label: "Kraft recycled stock",
            },
          },
        ],
      },
      {
        id: "finish",
        key: "finish",
        type: "radio",
        label: "Surface finish",
        helpText: "Use radio buttons when one premium finish must be selected.",
        sectionId: "card-basics",
        defaultValue: "matte",
        choices: [
          { id: "finish-matte", label: "Matte", value: "matte" },
          {
            id: "finish-gloss",
            label: "Gloss",
            value: "gloss",
            priceAdjustment: {
              amount: 6,
              label: "Gloss finish",
            },
          },
          {
            id: "finish-soft-touch",
            label: "Soft Touch",
            value: "soft-touch",
            priceAdjustment: {
              amount: 12,
              label: "Soft touch finish",
            },
          },
        ],
      },
      {
        id: "rounded_corners",
        key: "rounded_corners",
        type: "toggle",
        label: "Rounded corners",
        helpText:
          "A simple true / false add-on that changes price immediately.",
        sectionId: "card-basics",
        defaultValue: false,
        priceAdjustment: {
          amount: 8,
          label: "Rounded corners",
        },
      },
      {
        id: "add_custom_print",
        key: "add_custom_print",
        type: "toggle",
        label: "Add custom print",
        helpText:
          "When enabled, reveal the text and image fields needed to collect artwork details.",
        sectionId: "card-personalization",
        defaultValue: true,
        priceAdjustment: {
          amount: 12,
          label: "Custom print setup",
        },
      },
      {
        id: "card_front_text",
        key: "card_front_text",
        type: "text",
        label: "Front card text",
        helpText:
          "Visible only when custom print is enabled, with clear length controls.",
        sectionId: "card-personalization",
        placeholder: "Acme Studio",
        defaultValue: "Acme Studio",
        required: true,
        conditions: [
          {
            fieldId: "add_custom_print",
            operator: "equals",
            value: true,
          },
        ],
        validation: {
          required: true,
          minLength: 3,
          maxLength: 50,
        },
      },
      {
        id: "logo_upload",
        key: "logo_upload",
        type: "image",
        label: "Logo or artwork upload",
        helpText:
          "Support image upload fields for names, logos, or print-ready brand assets.",
        sectionId: "card-personalization",
        required: true,
        conditions: [
          {
            fieldId: "add_custom_print",
            operator: "equals",
            value: true,
          },
        ],
        validation: {
          required: true,
          allowedFileTypes: ["png", "jpg", "jpeg", "svg"],
          maxFiles: 1,
        },
      },
      {
        id: "gift_wrap",
        key: "gift_wrap",
        type: "toggle",
        label: "Gift wrap",
        helpText:
          "Reveal a gift note only when the customer wants premium packaging.",
        sectionId: "card-extras",
        defaultValue: false,
        priceAdjustment: {
          amount: 4.5,
          label: "Gift wrap",
        },
      },
      {
        id: "gift_message",
        key: "gift_message",
        type: "textarea",
        label: "Gift message",
        helpText:
          "Collect a clean note without overwhelming the default product form.",
        sectionId: "card-extras",
        placeholder: "Congrats on the launch!",
        conditions: [
          {
            fieldId: "gift_wrap",
            operator: "equals",
            value: true,
          },
        ],
        validation: {
          maxLength: 140,
        },
      },
    ],
  },
  {
    id: "template-event-flyers",
    slug: "event-flyer-builder",
    name: "Event Flyer Builder",
    summary:
      "Designed for flyer, brochure, and event-print products where quantity, size, artwork, and turnaround need to be managed together.",
    category: "Marketing collateral",
    useCase: "Flyers, menus, handouts, and campaign print packs",
    basePrice: 34,
    currencyCode: "USD",
    stylePresetId: "premium-canvas",
    featuredHighlights: [
      "File validation with multi-upload support",
      "Rush-production pricing",
      "Color and schedule capture",
    ],
    metrics: {
      activeProducts: 26,
      completionRate: "88%",
      averageLift: "+11% AOV",
    },
    assignments: [
      {
        id: "assign-flyer-collection",
        type: "collection",
        label: "Flyers",
        handle: "flyers",
        coverageCount: 12,
      },
      {
        id: "assign-flyer-product",
        type: "product",
        label: "A4 Event Flyer",
        handle: "a4-event-flyer",
        coverageCount: 1,
      },
      {
        id: "assign-flyer-template",
        type: "template",
        label: "product.campaign-print",
        handle: "product.campaign-print",
        coverageCount: 13,
      },
    ],
    sections: [
      {
        id: "flyer-format",
        title: "Format and Quantity",
        description: "Control the core dimensions and print-side logic.",
        layout: "two-column",
      },
      {
        id: "flyer-artwork",
        title: "Artwork Intake",
        description:
          "Gather print-ready files and campaign context in one place.",
        layout: "single",
      },
      {
        id: "flyer-extras",
        title: "Delivery Preferences",
        description: "Handle turnarounds and optional production extras.",
        layout: "two-column",
      },
    ],
    fields: [
      {
        id: "size",
        key: "size",
        type: "select",
        label: "Flyer size",
        helpText:
          "Offer standard size families with price deltas by selection.",
        sectionId: "flyer-format",
        defaultValue: "a4",
        choices: [
          { id: "size-a5", label: "A5", value: "a5" },
          {
            id: "size-a4",
            label: "A4",
            value: "a4",
            priceAdjustment: {
              amount: 8,
              label: "A4 format",
            },
          },
          {
            id: "size-a3",
            label: "A3",
            value: "a3",
            priceAdjustment: {
              amount: 19,
              label: "A3 format",
            },
          },
        ],
      },
      {
        id: "print_sides",
        key: "print_sides",
        type: "radio",
        label: "Print sides",
        helpText:
          "Drive valid combinations between size and output complexity.",
        sectionId: "flyer-format",
        defaultValue: "single",
        choices: [
          { id: "sides-single", label: "Single-sided", value: "single" },
          {
            id: "sides-double",
            label: "Double-sided",
            value: "double",
            priceAdjustment: {
              amount: 18,
              label: "Double-sided print",
            },
          },
        ],
      },
      {
        id: "flyer_quantity",
        key: "flyer_quantity",
        type: "number",
        label: "Quantity",
        helpText:
          "Structured numeric validation is key for print merchants with minimum runs.",
        sectionId: "flyer-format",
        required: true,
        defaultValue: 250,
        validation: {
          required: true,
          minValue: 50,
          maxValue: 10000,
        },
      },
      {
        id: "artwork_upload",
        key: "artwork_upload",
        type: "file",
        label: "Print-ready artwork files",
        helpText:
          "Accept multiple production files while restricting file types.",
        sectionId: "flyer-artwork",
        required: true,
        validation: {
          required: true,
          allowedFileTypes: ["pdf", "ai", "psd"],
          maxFiles: 3,
        },
      },
      {
        id: "campaign_notes",
        key: "campaign_notes",
        type: "textarea",
        label: "Campaign notes",
        helpText:
          "Collect extra instructions for wording, visual direction, or deadline details.",
        sectionId: "flyer-artwork",
        placeholder:
          "Mention target audience, must-have text, and delivery notes.",
        validation: {
          maxLength: 240,
        },
      },
      {
        id: "brand_color",
        key: "brand_color",
        type: "color",
        label: "Primary brand color",
        helpText:
          "Color selectors help merchants collect a quick design hint without extra back-and-forth.",
        sectionId: "flyer-artwork",
        defaultValue: "#c96d2d",
      },
      {
        id: "event_date",
        key: "event_date",
        type: "date",
        label: "Event date",
        helpText:
          "Useful for time-sensitive print jobs and proof prioritization.",
        sectionId: "flyer-extras",
        defaultValue: "2026-04-15",
      },
      {
        id: "rush_turnaround",
        key: "rush_turnaround",
        type: "toggle",
        label: "Rush turnaround",
        helpText:
          "Dynamic pricing applies when the customer requests a shorter production window.",
        sectionId: "flyer-extras",
        defaultValue: false,
        priceAdjustment: {
          amount: 25,
          label: "Rush turnaround",
        },
      },
      {
        id: "perforation",
        key: "perforation",
        type: "toggle",
        label: "Add perforation",
        helpText:
          "Example of an optional manufacturing service sold as an upsell.",
        sectionId: "flyer-extras",
        defaultValue: false,
        priceAdjustment: {
          amount: 11,
          label: "Perforation service",
        },
      },
    ],
  },
  {
    id: "template-industrial-signage",
    slug: "industrial-signage-kit",
    name: "Industrial Signage Kit",
    summary:
      "A denser B2B template for made-to-order signage where measurements, materials, cutouts, and specification files all matter.",
    category: "Industrial and B2B",
    useCase:
      "Site boards, warehouse signage, safety panels, and made-to-order installation work",
    basePrice: 128,
    currencyCode: "USD",
    stylePresetId: "industrial-compact",
    featuredHighlights: [
      "Measurement capture",
      "Technical file intake",
      "Condition-based manufacturing rules",
    ],
    metrics: {
      activeProducts: 11,
      completionRate: "95%",
      averageLift: "+18% AOV",
    },
    assignments: [
      {
        id: "assign-signage-type",
        type: "product_type",
        label: "Industrial Signage",
        handle: "industrial-signage",
        coverageCount: 5,
      },
      {
        id: "assign-signage-collection",
        type: "collection",
        label: "Safety Boards",
        handle: "safety-boards",
        coverageCount: 4,
      },
      {
        id: "assign-signage-template",
        type: "template",
        label: "product.signage-spec",
        handle: "product.signage-spec",
        coverageCount: 2,
      },
    ],
    sections: [
      {
        id: "signage-setup",
        title: "Board Setup",
        description:
          "Dimensions and substrate choices that define the base manufacturing path.",
        layout: "two-column",
      },
      {
        id: "signage-production",
        title: "Production Rules",
        description:
          "Conditional options that reveal only when advanced fabrication is required.",
        layout: "two-column",
      },
      {
        id: "signage-logistics",
        title: "Logistics and Notes",
        description:
          "Gather references, safety requirements, and delivery instructions.",
        layout: "single",
      },
    ],
    fields: [
      {
        id: "board_width",
        key: "board_width",
        type: "number",
        label: "Width",
        helpText:
          "Capture a custom measurement with clear min/max constraints.",
        sectionId: "signage-setup",
        inputSuffix: "cm",
        required: true,
        defaultValue: 120,
        validation: {
          required: true,
          minValue: 30,
          maxValue: 300,
        },
      },
      {
        id: "board_height",
        key: "board_height",
        type: "number",
        label: "Height",
        helpText:
          "Measurement pairs can feed both validation and downstream manufacturing logic.",
        sectionId: "signage-setup",
        inputSuffix: "cm",
        required: true,
        defaultValue: 60,
        validation: {
          required: true,
          minValue: 20,
          maxValue: 180,
        },
      },
      {
        id: "board_material",
        key: "board_material",
        type: "select",
        label: "Material",
        helpText:
          "Materials change durability, price, and sometimes the availability of downstream options.",
        sectionId: "signage-setup",
        defaultValue: "acp",
        choices: [
          { id: "material-alu", label: "Aluminum", value: "aluminum" },
          {
            id: "material-acp",
            label: "ACP",
            value: "acp",
            priceAdjustment: {
              amount: 18,
              label: "ACP material",
            },
          },
          {
            id: "material-acrylic",
            label: "Acrylic",
            value: "acrylic",
            priceAdjustment: {
              amount: 29,
              label: "Acrylic material",
            },
          },
        ],
      },
      {
        id: "mounting_holes",
        key: "mounting_holes",
        type: "toggle",
        label: "Pre-drilled mounting holes",
        helpText: "A straightforward upsell that updates totals immediately.",
        sectionId: "signage-production",
        defaultValue: true,
        priceAdjustment: {
          amount: 12,
          label: "Pre-drilled holes",
        },
      },
      {
        id: "add_cutouts",
        key: "add_cutouts",
        type: "toggle",
        label: "Add custom cutouts",
        helpText:
          "When enabled, reveal the technical file upload used by production.",
        sectionId: "signage-production",
        defaultValue: false,
        priceAdjustment: {
          amount: 35,
          label: "Custom cutouts",
        },
      },
      {
        id: "cutout_reference",
        key: "cutout_reference",
        type: "file",
        label: "Cutout reference file",
        helpText:
          "Support CAD, vector, or layout references for complex custom work.",
        sectionId: "signage-production",
        required: true,
        conditions: [
          {
            fieldId: "add_cutouts",
            operator: "equals",
            value: true,
          },
        ],
        validation: {
          required: true,
          allowedFileTypes: ["pdf", "svg", "dxf"],
          maxFiles: 2,
        },
      },
      {
        id: "safety_label",
        key: "safety_label",
        type: "toggle",
        label: "Add safety label pack",
        helpText:
          "Example of a technical accessory sold through the same configuration form.",
        sectionId: "signage-logistics",
        defaultValue: false,
        priceAdjustment: {
          amount: 9,
          label: "Safety label pack",
        },
      },
      {
        id: "reference_image",
        key: "reference_image",
        type: "image",
        label: "Reference photo",
        helpText:
          "Image uploads are ideal for on-site context, mockups, or existing sign references.",
        sectionId: "signage-logistics",
        validation: {
          allowedFileTypes: ["jpg", "jpeg", "png", "webp"],
          maxFiles: 2,
        },
      },
      {
        id: "installation_notes",
        key: "installation_notes",
        type: "textarea",
        label: "Installation notes",
        helpText:
          "Keep technical, delivery, or compliance notes tied to the order.",
        sectionId: "signage-logistics",
        placeholder:
          "Mounting height, access notes, or required compliance marks.",
        validation: {
          maxLength: 280,
        },
      },
    ],
  },
];

export function getTemplateBySlug(slug: string) {
  return optionTemplates.find((template) => template.slug === slug) ?? null;
}

export function getStylePresetById(id: string) {
  return designPresets.find((preset) => preset.id === id) ?? null;
}

export function buildDashboardStats() {
  const totalFields = optionTemplates.reduce(
    (sum, template) => sum + template.fields.length,
    0,
  );
  const totalAssignments = optionTemplates.reduce(
    (sum, template) => sum + template.assignments.length,
    0,
  );
  const totalLogicRules = optionTemplates.reduce(
    (sum, template) => sum + countLogicRules(template),
    0,
  );

  return {
    templateCount: optionTemplates.length,
    fieldCount: totalFields,
    assignmentCount: totalAssignments,
    logicRuleCount: totalLogicRules,
  };
}

export function buildTemplateLibrary() {
  return optionTemplates.map((template) => ({
    ...template,
    logicRuleCount: countLogicRules(template),
    pricedChoiceCount: countPricedChoices(template),
  }));
}
