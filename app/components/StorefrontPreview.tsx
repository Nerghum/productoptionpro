import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import styles from "./storefront-preview.module.css";
import type {
  FormState,
  FormValue,
  OptionField,
  OptionTemplate,
  StylePreset,
} from "../lib/product-options";
import {
  DEFAULT_STYLE_TOKENS,
  buildInitialFormState,
  calculateTemplateDelta,
  calculateTemplateTotals,
  formatCurrency,
  formatPriceAdjustment,
  getVisibleChoices,
  getVisibleFields,
  normalizeTemplateState,
  validateTemplate,
} from "../lib/product-options";

type StorefrontPreviewProps = {
  templates: OptionTemplate[];
  presets: StylePreset[];
  initialTemplateSlug?: string;
};

const DEFAULT_PREVIEW_PRESET: StylePreset = {
  id: "default-preview-preset",
  name: "Default preset",
  mood: "Fallback styling",
  description: "Neutral styling used when no design preset has been created yet.",
  previewLabel: "Default / fallback",
  labelPosition: "above",
  layout: "stacked",
  tokens: DEFAULT_STYLE_TOKENS,
};

function previewAcceptValue(field: OptionField) {
  if (!field.validation?.allowedFileTypes?.length) {
    return undefined;
  }

  return field.validation.allowedFileTypes
    .map((fileType) => `.${fileType}`)
    .join(",");
}

function previewStyle(preset: StylePreset) {
  return {
    "--preview-background": preset.tokens.background,
    "--preview-surface": preset.tokens.surface,
    "--preview-accent": preset.tokens.accent,
    "--preview-border": preset.tokens.border,
    "--preview-border-style": preset.tokens.borderStyle,
    "--preview-border-width": preset.tokens.borderWidth,
    "--preview-text": preset.tokens.text,
    "--preview-subtle-text": preset.tokens.subtleText,
    "--preview-button-background": preset.tokens.buttonBackground,
    "--preview-button-text": preset.tokens.buttonText,
    "--preview-button-style": preset.tokens.buttonStyle,
    "--preview-checkbox-style": preset.tokens.checkboxStyle,
    "--preview-field-gap": `${preset.tokens.fieldGap}px`,
    "--preview-font-family": preset.tokens.fontFamily,
    "--preview-font-size": `${preset.tokens.fontSize}px`,
    "--preview-radius": preset.tokens.radius,
    "--preview-field-background": preset.tokens.fieldBackground,
    "--preview-input-height": `${preset.tokens.inputHeight}px`,
    "--preview-section-padding": `${preset.tokens.sectionPadding}px`,
  } as CSSProperties;
}

function toNumberValue(value: FormValue | undefined) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string" && value !== "") {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? "" : parsed;
  }

  return "";
}

export function StorefrontPreview({
  templates,
  presets,
  initialTemplateSlug,
}: StorefrontPreviewProps) {
  const [selectedTemplateSlug, setSelectedTemplateSlug] = useState(
    initialTemplateSlug ?? templates[0]?.slug ?? "",
  );
  const template =
    templates.find((item) => item.slug === selectedTemplateSlug) ??
    templates[0];
  const preset =
    presets.find((item) => item.id === template?.stylePresetId) ??
    presets[0] ??
    DEFAULT_PREVIEW_PRESET;
  const [values, setValues] = useState<FormState>(() =>
    template ? buildInitialFormState(template) : {},
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!template) {
      return;
    }

    setValues(buildInitialFormState(template));
    setErrors({});
    setMessage(null);
  }, [template]);

  if (!template || !preset) {
    return null;
  }

  const visibleFields = getVisibleFields(template, values);
  const totals = calculateTemplateTotals(template, values);
  const priceDelta = calculateTemplateDelta(template, values);

  function updateFieldValue(fieldId: string, value: FormValue) {
    setValues((currentValues) =>
      normalizeTemplateState(template, {
        ...currentValues,
        [fieldId]: value,
      }),
    );

    setErrors((currentErrors) => {
      if (!currentErrors[fieldId]) {
        return currentErrors;
      }

      const nextErrors = { ...currentErrors };
      delete nextErrors[fieldId];
      return nextErrors;
    });
  }

  function validateConfiguration() {
    const nextErrors = validateTemplate(template, values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length === 0) {
      setMessage({
        tone: "success",
        text: "Configuration passed validation. This order is ready for cart submission.",
      });
      return;
    }

    setMessage({
      tone: "error",
      text: "A few visible fields still need attention before checkout.",
    });
  }

  function resetPreview() {
    setValues(buildInitialFormState(template));
    setErrors({});
    setMessage(null);
  }

  function renderField(field: OptionField) {
    const value = values[field.id];
    const priceLabel = formatPriceAdjustment(
      field.priceAdjustment,
      template.currencyCode,
    );

    switch (field.type) {
      case "text":
      case "date":
        return (
          <input
            className={styles.previewInput}
            type={field.type === "date" ? "date" : "text"}
            value={typeof value === "string" ? value : ""}
            placeholder={field.placeholder}
            onChange={(event) =>
              updateFieldValue(field.id, event.currentTarget.value)
            }
          />
        );
      case "textarea":
        return (
          <textarea
            className={styles.previewTextarea}
            rows={4}
            value={typeof value === "string" ? value : ""}
            placeholder={field.placeholder}
            onChange={(event) =>
              updateFieldValue(field.id, event.currentTarget.value)
            }
          />
        );
      case "number":
        return (
          <div style={{ position: "relative" }}>
            <input
              className={styles.previewInput}
              type="number"
              value={toNumberValue(value)}
              onChange={(event) =>
                updateFieldValue(
                  field.id,
                  event.currentTarget.value === ""
                    ? ""
                    : Number(event.currentTarget.value),
                )
              }
            />
            {field.inputSuffix ? (
              <span
                style={{
                  position: "absolute",
                  right: "1rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--preview-subtle-text)",
                  fontSize: "0.88rem",
                  fontWeight: 700,
                }}
              >
                {field.inputSuffix}
              </span>
            ) : null}
          </div>
        );
      case "select":
        return (
          <select
            className={styles.select}
            value={typeof value === "string" ? value : ""}
            onChange={(event) =>
              updateFieldValue(field.id, event.currentTarget.value)
            }
          >
            {getVisibleChoices(field, values).map((choice) => (
              <option key={choice.id} value={choice.value}>
                {choice.label}
              </option>
            ))}
          </select>
        );
      case "radio":
        return (
          <div className={styles.choiceGrid}>
            {getVisibleChoices(field, values).map((choice) => (
              <label key={choice.id} className={styles.choiceItem}>
                <input
                  type="radio"
                  name={field.id}
                  checked={value === choice.value}
                  onChange={() => updateFieldValue(field.id, choice.value)}
                />
                <span className={styles.choiceLabel}>
                  <span>{choice.label}</span>
                  {choice.helpText ? (
                    <span className={styles.choiceHelp}>{choice.helpText}</span>
                  ) : null}
                </span>
                {choice.priceAdjustment ? (
                  <span className={styles.choicePrice}>
                    {formatPriceAdjustment(
                      choice.priceAdjustment,
                      template.currencyCode,
                    )}
                  </span>
                ) : null}
              </label>
            ))}
          </div>
        );
      case "checkbox":
        return (
          <div className={styles.choiceGrid}>
            {getVisibleChoices(field, values).map((choice) => {
              const currentValues = Array.isArray(value) ? value : [];
              const checked = currentValues.includes(choice.value);

              return (
                <label key={choice.id} className={styles.choiceItem}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) => {
                      const nextValues = event.currentTarget.checked
                        ? [...currentValues, choice.value]
                        : currentValues.filter((item) => item !== choice.value);
                      updateFieldValue(field.id, nextValues);
                    }}
                  />
                  <span className={styles.choiceLabel}>
                    <span>{choice.label}</span>
                    {choice.helpText ? (
                      <span className={styles.choiceHelp}>
                        {choice.helpText}
                      </span>
                    ) : null}
                  </span>
                  {choice.priceAdjustment ? (
                    <span className={styles.choicePrice}>
                      {formatPriceAdjustment(
                        choice.priceAdjustment,
                        template.currencyCode,
                      )}
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
        );
      case "toggle":
        return (
          <div className={styles.toggleRow}>
            <button
              className={`${styles.toggle} ${value ? styles.toggleActive : ""}`}
              type="button"
              onClick={() => updateFieldValue(field.id, !value)}
              aria-pressed={value === true}
            >
              <span className={styles.toggleKnob} />
            </button>
            <div className={styles.choiceLabel}>
              <span>{value === true ? "Enabled" : "Disabled"}</span>
              {priceLabel ? (
                <span className={styles.choiceHelp}>{priceLabel}</span>
              ) : null}
            </div>
          </div>
        );
      case "color":
        return (
          <div
            style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}
          >
            <input
              className={styles.colorInput}
              type="color"
              value={typeof value === "string" ? value : "#000000"}
              onChange={(event) =>
                updateFieldValue(field.id, event.currentTarget.value)
              }
            />
            <span
              style={{ color: "var(--preview-subtle-text)", fontWeight: 700 }}
            >
              {typeof value === "string" ? value.toUpperCase() : "#000000"}
            </span>
          </div>
        );
      case "file":
      case "image":
        return (
          <div className={styles.fieldShell}>
            <input
              className={styles.previewInput}
              type="file"
              accept={previewAcceptValue(field)}
              multiple={(field.validation?.maxFiles ?? 1) > 1}
              onChange={(event) => {
                const fileNames = Array.from(
                  event.currentTarget.files ?? [],
                ).map((file) => file.name);
                updateFieldValue(field.id, fileNames);
              }}
            />
            {Array.isArray(value) && value.length > 0 ? (
              <ul className={styles.fileList}>
                {value.map((fileName) => (
                  <li key={fileName}>{fileName}</li>
                ))}
              </ul>
            ) : (
              <span className={styles.emptyState}>No files selected yet.</span>
            )}
          </div>
        );
      default:
        return null;
    }
  }

  return (
    <div className={styles.shell}>
      <aside className={styles.controlPanel}>
        <div className={styles.panelCard}>
          <label className={styles.panelLabel} htmlFor="template-selector">
            Preview template
          </label>
          <select
            id="template-selector"
            className={styles.select}
            value={selectedTemplateSlug}
            onChange={(event) =>
              setSelectedTemplateSlug(event.currentTarget.value)
            }
          >
            {templates.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.panelCard}>
          <div className={styles.panelMeta}>
            <div className={styles.metricRow}>
              <span>Design preset</span>
              <span className={styles.metricValue}>{preset.name}</span>
            </div>
            <div className={styles.metricRow}>
              <span>Field types</span>
              <span className={styles.metricValue}>
                {new Set(template.fields.map((field) => field.type)).size}{" "}
                configured
              </span>
            </div>
            <div className={styles.metricRow}>
              <span>Visible fields</span>
              <span className={styles.metricValue}>{visibleFields.length}</span>
            </div>
            <div className={styles.metricRow}>
              <span>Assignments</span>
              <span className={styles.metricValue}>
                {template.assignments.length}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.panelCard}>
          <div className={styles.panelMeta}>
            {template.featuredHighlights.map((highlight) => (
              <div key={highlight} className={styles.metricRow}>
                <span>{highlight}</span>
                <span className={styles.metricValue}>Live</span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <section
        className={styles.previewSurface}
        style={previewStyle(preset)}
        data-button-style={preset.tokens.buttonStyle}
        data-checkbox-style={preset.tokens.checkboxStyle}
      >
        <div className={styles.previewInner}>
          <div className={styles.previewHeader}>
            <div>
              <span className={styles.eyebrow}>{preset.previewLabel}</span>
              <h2 className={styles.previewTitle}>{template.name}</h2>
              <p className={styles.previewSummary}>{template.summary}</p>
            </div>

            <div className={styles.pricingCard}>
              <span className={styles.pricingLabel}>Estimated live price</span>
              <span className={styles.pricingValue}>
                {formatCurrency(totals.total, template.currencyCode)}
              </span>
              <div className={styles.pricingBreakdown}>
              <div className={styles.pricingRow}>
                <span>Base product</span>
                <span>
                  {formatCurrency(totals.basePrice, template.currencyCode)}
                </span>
              </div>
              <div className={styles.pricingRow}>
                <span>Option delta</span>
                <span>
                  {priceDelta === 0
                    ? "Included"
                    : formatCurrency(priceDelta, template.currencyCode)}
                </span>
              </div>
                {totals.adjustments.length > 0 ? (
                  totals.adjustments.map((adjustment, index) => (
                    <div
                      className={styles.pricingRow}
                      key={`${adjustment.label}-${index}`}
                    >
                      <span>{adjustment.label}</span>
                      <span>
                        {formatCurrency(
                          adjustment.amount,
                          template.currencyCode,
                        )}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className={styles.pricingRow}>
                    <span>Adjustments</span>
                    <span>None yet</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {message ? (
            <div
              className={
                message.tone === "success"
                  ? styles.messageSuccess
                  : styles.messageError
              }
            >
              {message.text}
            </div>
          ) : null}

          {template.sections.map((section) => {
            const sectionFields = visibleFields.filter(
              (field) => field.sectionId === section.id,
            );

            if (sectionFields.length === 0) {
              return null;
            }

            return (
              <section key={section.id} className={styles.sectionCard}>
                <div>
                  <h3 className={styles.sectionTitle}>{section.title}</h3>
                  <p className={styles.sectionDescription}>
                    {section.description}
                  </p>
                </div>

                <div
                  className={
                    section.layout === "two-column"
                      ? styles.fieldGridSplit
                      : styles.fieldGridSingle
                  }
                >
                  {sectionFields.map((field) => (
                    <div key={field.id} className={styles.fieldShell}>
                      <div className={styles.fieldLabelRow}>
                        <label className={styles.fieldLabel} htmlFor={field.id}>
                          {field.label}
                          {field.required ? (
                            <span className={styles.required}> *</span>
                          ) : null}
                        </label>
                        {formatPriceAdjustment(
                          field.priceAdjustment,
                          template.currencyCode,
                        ) ? (
                          <span className={styles.pill}>
                            {formatPriceAdjustment(
                              field.priceAdjustment,
                              template.currencyCode,
                            )}
                          </span>
                        ) : null}
                      </div>
                      {renderField(field)}
                      <span className={styles.fieldHint}>{field.helpText}</span>
                      {errors[field.id] ? (
                        <span className={styles.fieldError}>
                          {errors[field.id]}
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            );
          })}

          <div className={styles.footerBar}>
            <div className={styles.footerMeta}>
              <span className={styles.pill}>{template.useCase}</span>
              <span className={styles.pill}>
                {template.assignments.length} assignment rule(s)
              </span>
              <span className={styles.pill}>{preset.mood}</span>
            </div>

            <div className={styles.actionRow}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={resetPreview}
              >
                Reset
              </button>
              <button
                type="button"
                className={styles.actionButton}
                onClick={validateConfiguration}
              >
                Validate configuration
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
