-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" TIMESTAMP(3),
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,
    "refreshToken" TEXT,
    "refreshTokenExpires" TIMESTAMP(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DesignPreset" (
    "id" TEXT NOT NULL,
    "shopDomain" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "description" TEXT,
    "mood" TEXT,
    "layout" TEXT,
    "labelPosition" TEXT,
    "settingsConfig" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DesignPreset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OptionTemplate" (
    "id" TEXT NOT NULL,
    "shopDomain" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "handle" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT,
    "useCase" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "basePrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "currencyCode" TEXT NOT NULL DEFAULT 'USD',
    "activeProducts" INTEGER NOT NULL DEFAULT 0,
    "completionRate" TEXT,
    "averageLift" TEXT,
    "stylePresetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OptionTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OptionSection" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "layout" TEXT NOT NULL DEFAULT 'single',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OptionSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OptionField" (
    "id" TEXT NOT NULL,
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
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OptionField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TemplateAssignment" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetLabel" TEXT NOT NULL,
    "targetHandle" TEXT NOT NULL,
    "coverageCount" INTEGER NOT NULL DEFAULT 0,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TemplateAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DesignPreset_shopDomain_idx" ON "DesignPreset"("shopDomain");

-- CreateIndex
CREATE UNIQUE INDEX "DesignPreset_shopDomain_handle_key" ON "DesignPreset"("shopDomain", "handle");

-- CreateIndex
CREATE INDEX "OptionTemplate_shopDomain_idx" ON "OptionTemplate"("shopDomain");

-- CreateIndex
CREATE UNIQUE INDEX "OptionTemplate_shopDomain_handle_key" ON "OptionTemplate"("shopDomain", "handle");

-- CreateIndex
CREATE INDEX "OptionSection_templateId_sortOrder_idx" ON "OptionSection"("templateId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "OptionSection_templateId_key_key" ON "OptionSection"("templateId", "key");

-- CreateIndex
CREATE INDEX "OptionField_templateId_sortOrder_idx" ON "OptionField"("templateId", "sortOrder");

-- CreateIndex
CREATE INDEX "OptionField_templateId_sectionKey_idx" ON "OptionField"("templateId", "sectionKey");

-- CreateIndex
CREATE UNIQUE INDEX "OptionField_templateId_key_key" ON "OptionField"("templateId", "key");

-- CreateIndex
CREATE INDEX "TemplateAssignment_templateId_priority_idx" ON "TemplateAssignment"("templateId", "priority");

-- AddForeignKey
ALTER TABLE "OptionTemplate" ADD CONSTRAINT "OptionTemplate_stylePresetId_fkey" FOREIGN KEY ("stylePresetId") REFERENCES "DesignPreset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OptionSection" ADD CONSTRAINT "OptionSection_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "OptionTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OptionField" ADD CONSTRAINT "OptionField_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "OptionTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TemplateAssignment" ADD CONSTRAINT "TemplateAssignment_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "OptionTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

