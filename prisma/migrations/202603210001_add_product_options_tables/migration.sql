CREATE TABLE IF NOT EXISTS "DesignPreset" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "shopDomain" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "handle" TEXT NOT NULL,
  "description" TEXT,
  "mood" TEXT,
  "layout" TEXT,
  "labelPosition" TEXT,
  "settingsConfig" TEXT NOT NULL,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "OptionTemplate" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "shopDomain" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "handle" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "category" TEXT,
  "useCase" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "basePrice" REAL NOT NULL DEFAULT 0,
  "currencyCode" TEXT NOT NULL DEFAULT 'USD',
  "activeProducts" INTEGER NOT NULL DEFAULT 0,
  "completionRate" TEXT,
  "averageLift" TEXT,
  "stylePresetId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "OptionTemplate_stylePresetId_fkey"
    FOREIGN KEY ("stylePresetId")
    REFERENCES "DesignPreset" ("id")
    ON DELETE SET NULL
    ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "OptionSection" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "templateId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "layout" TEXT NOT NULL DEFAULT 'single',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "OptionSection_templateId_fkey"
    FOREIGN KEY ("templateId")
    REFERENCES "OptionTemplate" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "OptionField" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "templateId" TEXT NOT NULL,
  "sectionKey" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "helpText" TEXT,
  "placeholder" TEXT,
  "defaultValue" TEXT,
  "inputSuffix" TEXT,
  "isRequired" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "validationConfig" TEXT,
  "conditionConfig" TEXT,
  "pricingConfig" TEXT,
  "choiceConfig" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "OptionField_templateId_fkey"
    FOREIGN KEY ("templateId")
    REFERENCES "OptionTemplate" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "TemplateAssignment" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "templateId" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetLabel" TEXT NOT NULL,
  "targetHandle" TEXT NOT NULL,
  "coverageCount" INTEGER NOT NULL DEFAULT 0,
  "priority" INTEGER NOT NULL DEFAULT 0,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "TemplateAssignment_templateId_fkey"
    FOREIGN KEY ("templateId")
    REFERENCES "OptionTemplate" ("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "DesignPreset_shopDomain_idx"
  ON "DesignPreset"("shopDomain");

CREATE UNIQUE INDEX IF NOT EXISTS "DesignPreset_shopDomain_handle_key"
  ON "DesignPreset"("shopDomain", "handle");

CREATE INDEX IF NOT EXISTS "OptionTemplate_shopDomain_idx"
  ON "OptionTemplate"("shopDomain");

CREATE UNIQUE INDEX IF NOT EXISTS "OptionTemplate_shopDomain_handle_key"
  ON "OptionTemplate"("shopDomain", "handle");

CREATE INDEX IF NOT EXISTS "OptionSection_templateId_sortOrder_idx"
  ON "OptionSection"("templateId", "sortOrder");

CREATE UNIQUE INDEX IF NOT EXISTS "OptionSection_templateId_key_key"
  ON "OptionSection"("templateId", "key");

CREATE INDEX IF NOT EXISTS "OptionField_templateId_sortOrder_idx"
  ON "OptionField"("templateId", "sortOrder");

CREATE INDEX IF NOT EXISTS "OptionField_templateId_sectionKey_idx"
  ON "OptionField"("templateId", "sectionKey");

CREATE UNIQUE INDEX IF NOT EXISTS "OptionField_templateId_key_key"
  ON "OptionField"("templateId", "key");

CREATE INDEX IF NOT EXISTS "TemplateAssignment_templateId_priority_idx"
  ON "TemplateAssignment"("templateId", "priority");
