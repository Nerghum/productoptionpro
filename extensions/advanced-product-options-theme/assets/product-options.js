(function () {
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCurrency(amount, currency) {
    return new Intl.NumberFormat("en-US", {
      currency: currency || "USD",
      maximumFractionDigits: 2,
      style: "currency",
    }).format(Number(amount || 0));
  }

  function formatPriceAdjustment(adjustment, currency) {
    if (!adjustment) {
      return "";
    }

    if (adjustment.type === "percentage") {
      return (adjustment.amount > 0 ? "+" : "") + adjustment.amount + "%";
    }

    return (
      (adjustment.amount > 0 ? "+" : "") +
      formatCurrency(adjustment.amount, currency)
    );
  }

  function normalizeNumber(value) {
    if (typeof value === "number") {
      return value;
    }

    if (typeof value === "string" && value.trim() !== "") {
      var parsed = Number(value);
      return Number.isNaN(parsed) ? null : parsed;
    }

    return null;
  }

  function hasValue(value) {
    if (Array.isArray(value)) {
      return value.length > 0;
    }

    if (typeof value === "boolean") {
      return value;
    }

    if (typeof value === "number") {
      return true;
    }

    return value !== undefined && value !== null && value !== "";
  }

  function matchesCondition(condition, values) {
    var current = values[condition.fieldId];

    switch (condition.operator) {
      case "truthy":
        return Boolean(current);
      case "equals":
        return current === condition.value;
      case "notEquals":
        return current !== condition.value;
      case "includes":
        return Array.isArray(current)
          ? current.indexOf(String(condition.value)) >= 0
          : String(current || "").indexOf(String(condition.value || "")) >= 0;
      case "greaterThan":
        return (normalizeNumber(current) || 0) > Number(condition.value || 0);
      default:
        return true;
    }
  }

  function isFieldVisible(field, values) {
    return (field.conditions || []).every(function (condition) {
      return matchesCondition(condition, values);
    });
  }

  function isChoiceVisible(choice, values) {
    return (choice.conditions || []).every(function (condition) {
      return matchesCondition(condition, values);
    });
  }

  function getVisibleChoices(field, values) {
    return (field.choices || []).filter(function (choice) {
      return isChoiceVisible(choice, values);
    });
  }

  function getVisibleFields(template, values) {
    return template.fields.filter(function (field) {
      return isFieldVisible(field, values);
    });
  }

  function normalizeValues(template, values) {
    var nextValues = Object.assign({}, values);

    template.fields.forEach(function (field) {
      var currentValue = nextValues[field.id];
      var visibleChoices = getVisibleChoices(field, nextValues);

      if (field.type === "select" || field.type === "radio") {
        if (
          typeof currentValue === "string" &&
          visibleChoices.some(function (choice) {
            return choice.value === currentValue;
          })
        ) {
          return;
        }

        nextValues[field.id] = visibleChoices[0] ? visibleChoices[0].value : "";
        return;
      }

      if (field.type === "checkbox" && Array.isArray(currentValue)) {
        nextValues[field.id] = currentValue.filter(function (selectedValue) {
          return visibleChoices.some(function (choice) {
            return choice.value === selectedValue;
          });
        });
      }
    });

    return nextValues;
  }

  function buildInitialValues(template) {
    return normalizeValues(template, template.fields.reduce(function (state, field) {
      if (field.defaultValue !== undefined) {
        state[field.id] = field.defaultValue;
        return state;
      }

      if (field.type === "checkbox" || field.type === "file" || field.type === "image") {
        state[field.id] = [];
        return state;
      }

      if (field.type === "toggle") {
        state[field.id] = false;
        return state;
      }

      if (field.type === "select" || field.type === "radio") {
        state[field.id] = getVisibleChoices(field, state)[0]
          ? getVisibleChoices(field, state)[0].value
          : "";
        return state;
      }

      state[field.id] = "";
      return state;
    }, {}));
  }

  function resolvePriceAdjustmentAmount(adjustment, basePrice) {
    if (!adjustment) {
      return 0;
    }

    if (adjustment.type === "percentage") {
      return Number(((Number(basePrice || 0) * Number(adjustment.amount || 0)) / 100).toFixed(2));
    }

    return Number(adjustment.amount || 0);
  }

  function parseVariantPrices(block) {
    var rawValue = block.dataset.variantPrices;

    if (!rawValue) {
      return {};
    }

    try {
      return JSON.parse(rawValue);
    } catch (_error) {
      return {};
    }
  }

  function getCurrentVariantId(state) {
    if (!state.form) {
      return "";
    }

    var variantInput = state.form.elements.namedItem("id");

    if (!variantInput) {
      return "";
    }

    if (variantInput instanceof RadioNodeList) {
      return variantInput.value || "";
    }

    return variantInput.value || "";
  }

  function getCurrentBasePrice(block, state) {
    var variantId = getCurrentVariantId(state);

    if (
      variantId &&
      state.variantPrices &&
      Object.prototype.hasOwnProperty.call(state.variantPrices, variantId)
    ) {
      return Number(state.variantPrices[variantId] || 0);
    }

    return Number(block.dataset.basePrice || state.template.basePrice || 0);
  }

  function getCurrencyCode(block, template) {
    return block.dataset.currency || template.currencyCode || "USD";
  }

  function calculateTotals(template, values, basePrice) {
    var adjustments = [];
    var visibleFields = getVisibleFields(template, values);
    var normalizedBasePrice = Number(basePrice || 0);

    visibleFields.forEach(function (field) {
      var currentValue = values[field.id];

      if (field.priceAdjustment && hasValue(currentValue)) {
        adjustments.push({
          amount: resolvePriceAdjustmentAmount(field.priceAdjustment, normalizedBasePrice),
          label: field.priceAdjustment.label || field.label,
        });
      }

      if (
        (field.type === "select" || field.type === "radio") &&
        typeof currentValue === "string"
      ) {
        getVisibleChoices(field, values).forEach(function (choice) {
          if (choice.value === currentValue && choice.priceAdjustment) {
            adjustments.push({
              amount: resolvePriceAdjustmentAmount(choice.priceAdjustment, normalizedBasePrice),
              label: choice.priceAdjustment.label || choice.label,
            });
          }
        });
      }

      if (field.type === "checkbox" && Array.isArray(currentValue)) {
        currentValue.forEach(function (selectedValue) {
          getVisibleChoices(field, values).forEach(function (choice) {
            if (choice.value === selectedValue && choice.priceAdjustment) {
              adjustments.push({
                amount: resolvePriceAdjustmentAmount(choice.priceAdjustment, normalizedBasePrice),
                label: choice.priceAdjustment.label || choice.label,
              });
            }
          });
        });
      }
    });

    return {
      adjustments: adjustments,
      basePrice: normalizedBasePrice,
      total:
        normalizedBasePrice +
        adjustments.reduce(function (sum, adjustment) {
          return sum + Number(adjustment.amount || 0);
        }, 0),
    };
  }

  function hasValidChoiceSelection(field, value, values) {
    var visibleChoices = getVisibleChoices(field, values);

    if (field.type === "select" || field.type === "radio") {
      if (typeof value !== "string" || value === "") {
        return true;
      }

      return visibleChoices.some(function (choice) {
        return choice.value === value;
      });
    }

    if (field.type === "checkbox" && Array.isArray(value)) {
      return value.every(function (selectedValue) {
        return visibleChoices.some(function (choice) {
          return choice.value === selectedValue;
        });
      });
    }

    return true;
  }

  function validateTemplate(template, values, uploads) {
    var errors = {};

    getVisibleFields(template, values).forEach(function (field) {
      var value = values[field.id];
      var validation = field.validation || {};

      if ((field.required || validation.required) && !hasValue(value)) {
        errors[field.id] = "This field is required.";
        return;
      }

      if (!hasValidChoiceSelection(field, value, values)) {
        errors[field.id] = "Select a valid available option.";
        return;
      }

      if (typeof value === "string" && value.trim() !== "") {
        if (
          validation.minLength !== undefined &&
          value.trim().length < validation.minLength
        ) {
          errors[field.id] =
            "Enter at least " + validation.minLength + " characters.";
          return;
        }

        if (
          validation.maxLength !== undefined &&
          value.trim().length > validation.maxLength
        ) {
          errors[field.id] =
            "Keep this under " + validation.maxLength + " characters.";
          return;
        }
      }

      var numericValue = normalizeNumber(value);

      if (numericValue !== null) {
        if (
          validation.minValue !== undefined &&
          numericValue < validation.minValue
        ) {
          errors[field.id] =
            "Use a value of at least " + validation.minValue + ".";
          return;
        }

        if (
          validation.maxValue !== undefined &&
          numericValue > validation.maxValue
        ) {
          errors[field.id] =
            "Use a value of " + validation.maxValue + " or less.";
          return;
        }
      }

      if (field.type === "file" || field.type === "image") {
        var uploadItems = uploads[field.id] || [];
        var fileNames = Array.isArray(value) ? value : [];

        if ((field.required || validation.required) && uploadItems.length === 0) {
          errors[field.id] = "Upload the required file before continuing.";
          return;
        }

        if (
          validation.maxFiles !== undefined &&
          fileNames.length > validation.maxFiles
        ) {
          errors[field.id] =
            "Upload up to " + validation.maxFiles + " file(s).";
          return;
        }

        if (validation.allowedFileTypes && validation.allowedFileTypes.length) {
          var invalidFile = fileNames.find(function (fileName) {
            return !validation.allowedFileTypes.some(function (allowedType) {
              return (
                String(fileName).toLowerCase().slice(-allowedType.length - 1) ===
                "." + String(allowedType).toLowerCase()
              );
            });
          });

          if (invalidFile) {
            errors[field.id] =
              "Allowed file types: " +
              validation.allowedFileTypes.join(", ") +
              ".";
          }
        }
      }
    });

    return errors;
  }

  function previewAcceptValue(field) {
    if (!field.validation || !field.validation.allowedFileTypes) {
      return "";
    }

    return field.validation.allowedFileTypes
      .map(function (fileType) {
        return "." + fileType;
      })
      .join(",");
  }

  function renderChoiceHelp(choice, currency) {
    var bits = [];

    if (choice.helpText) {
      bits.push('<span class="apo-hint">' + escapeHtml(choice.helpText) + "</span>");
    }

    if (choice.priceAdjustment) {
      bits.push(
        '<span class="apo-choice-price">' +
          escapeHtml(formatPriceAdjustment(choice.priceAdjustment, currency)) +
          "</span>",
      );
    }

    return bits.join("");
  }

  function renderField(field, state, template) {
    var value = state.values[field.id];
    var error = state.errors[field.id];
    var uploadItems = state.uploads[field.id] || [];
    var isUploading = Boolean(state.uploading[field.id]);
    var priceLabel = formatPriceAdjustment(field.priceAdjustment, template.currencyCode);
    var header =
      '<div class="apo-field-head">' +
      '<label for="apo-' +
      escapeHtml(field.id) +
      '">' +
      escapeHtml(field.label) +
      (field.required ? ' <span class="apo-required">*</span>' : "") +
      "</label>" +
      (priceLabel
        ? '<span class="apo-field-price">' + escapeHtml(priceLabel) + "</span>"
        : "") +
      "</div>";
    var hint = field.helpText
      ? '<div class="apo-hint">' + escapeHtml(field.helpText) + "</div>"
      : "";
    var errorMarkup = error
      ? '<div class="apo-error">' + escapeHtml(error) + "</div>"
      : "";

    if (field.type === "text" || field.type === "date") {
      return (
        '<div class="apo-field">' +
        header +
        '<input id="apo-' +
        escapeHtml(field.id) +
        '" class="apo-input" type="' +
        (field.type === "date" ? "date" : "text") +
        '" data-field-id="' +
        escapeHtml(field.id) +
        '" value="' +
        escapeHtml(typeof value === "string" ? value : "") +
        '" placeholder="' +
        escapeHtml(field.placeholder || "") +
        '">' +
        hint +
        errorMarkup +
        "</div>"
      );
    }

    if (field.type === "textarea") {
      return (
        '<div class="apo-field">' +
        header +
        '<textarea id="apo-' +
        escapeHtml(field.id) +
        '" class="apo-textarea" rows="4" data-field-id="' +
        escapeHtml(field.id) +
        '" placeholder="' +
        escapeHtml(field.placeholder || "") +
        '">' +
        escapeHtml(typeof value === "string" ? value : "") +
        "</textarea>" +
        hint +
        errorMarkup +
        "</div>"
      );
    }

    if (field.type === "number") {
      return (
        '<div class="apo-field">' +
        header +
        '<div class="apo-number-shell">' +
        '<input id="apo-' +
        escapeHtml(field.id) +
        '" class="apo-input" type="number" data-field-id="' +
        escapeHtml(field.id) +
        '" value="' +
        escapeHtml(value === "" || value === undefined ? "" : String(value)) +
        '">' +
        (field.inputSuffix
          ? '<span class="apo-number-suffix">' +
            escapeHtml(field.inputSuffix) +
            "</span>"
          : "") +
        "</div>" +
        hint +
        errorMarkup +
        "</div>"
      );
    }

    if (field.type === "select") {
      var selectChoices = getVisibleChoices(field, state.values);

      return (
        '<div class="apo-field">' +
        header +
        '<select id="apo-' +
        escapeHtml(field.id) +
        '" class="apo-select" data-field-id="' +
        escapeHtml(field.id) +
        '">' +
        selectChoices
          .map(function (choice) {
            return (
              '<option value="' +
              escapeHtml(choice.value) +
              '"' +
              (value === choice.value ? " selected" : "") +
              ">" +
              escapeHtml(choice.label) +
              "</option>"
            );
          })
          .join("") +
        "</select>" +
        hint +
        errorMarkup +
        "</div>"
      );
    }

    if (field.type === "radio") {
      var radioChoices = getVisibleChoices(field, state.values);

      return (
        '<div class="apo-field">' +
        header +
        '<div class="apo-choice-list">' +
        radioChoices
          .map(function (choice) {
            return (
              '<label class="apo-choice">' +
              '<input type="radio" name="' +
              escapeHtml(field.id) +
              '" data-field-id="' +
              escapeHtml(field.id) +
              '" value="' +
              escapeHtml(choice.value) +
              '"' +
              (value === choice.value ? " checked" : "") +
              ">" +
              '<span class="apo-choice-copy"><span>' +
              escapeHtml(choice.label) +
              "</span>" +
              renderChoiceHelp(choice, template.currencyCode) +
              "</span>" +
              "</label>"
            );
          })
          .join("") +
        "</div>" +
        hint +
        errorMarkup +
        "</div>"
      );
    }

    if (field.type === "checkbox") {
      var currentValues = Array.isArray(value) ? value : [];
      var checkboxChoices = getVisibleChoices(field, state.values);

      return (
        '<div class="apo-field">' +
        header +
        '<div class="apo-choice-list">' +
        checkboxChoices
          .map(function (choice) {
            return (
              '<label class="apo-choice">' +
              '<input type="checkbox" data-field-id="' +
              escapeHtml(field.id) +
              '" data-choice-value="' +
              escapeHtml(choice.value) +
              '"' +
              (currentValues.indexOf(choice.value) >= 0 ? " checked" : "") +
              ">" +
              '<span class="apo-choice-copy"><span>' +
              escapeHtml(choice.label) +
              "</span>" +
              renderChoiceHelp(choice, template.currencyCode) +
              "</span>" +
              "</label>"
            );
          })
          .join("") +
        "</div>" +
        hint +
        errorMarkup +
        "</div>"
      );
    }

    if (field.type === "toggle") {
      return (
        '<div class="apo-field">' +
        header +
        '<div class="apo-toggle">' +
        '<button class="apo-switch' +
        (value === true ? " is-active" : "") +
        '" type="button" data-apo-toggle data-field-id="' +
        escapeHtml(field.id) +
        '" aria-pressed="' +
        (value === true ? "true" : "false") +
        '"></button>' +
        '<div class="apo-choice-copy"><span>' +
        (value === true ? "Enabled" : "Disabled") +
        "</span>" +
        (priceLabel ? '<span class="apo-hint">' + escapeHtml(priceLabel) + "</span>" : "") +
        "</div>" +
        "</div>" +
        hint +
        errorMarkup +
        "</div>"
      );
    }

    if (field.type === "color") {
      return (
        '<div class="apo-field">' +
        header +
        '<div class="apo-color-row">' +
        '<input id="apo-' +
        escapeHtml(field.id) +
        '" class="apo-color-input" type="color" data-field-id="' +
        escapeHtml(field.id) +
        '" value="' +
        escapeHtml(typeof value === "string" && value ? value : "#000000") +
        '">' +
        '<span class="apo-color-value">' +
        escapeHtml(typeof value === "string" && value ? value.toUpperCase() : "#000000") +
        "</span>" +
        "</div>" +
        hint +
        errorMarkup +
        "</div>"
      );
    }

    if (field.type === "file" || field.type === "image") {
      return (
        '<div class="apo-field">' +
        header +
        '<input id="apo-' +
        escapeHtml(field.id) +
        '" class="apo-input" type="file" data-field-id="' +
        escapeHtml(field.id) +
        '" data-field-kind="' +
        escapeHtml(field.type) +
        '" accept="' +
        escapeHtml(previewAcceptValue(field)) +
        '"' +
        ((field.validation && field.validation.maxFiles > 1) ? " multiple" : "") +
        ">" +
        (isUploading
          ? '<div class="apo-upload-status">Uploading to Shopify...</div>'
          : "") +
        (uploadItems.length
          ? '<ul class="apo-file-list">' +
            uploadItems
              .map(function (item) {
                return (
                  "<li>" +
                  escapeHtml(item.name) +
                  (item.url
                    ? ' <a href="' +
                      escapeHtml(item.url) +
                      '" target="_blank" rel="noreferrer">view</a>'
                    : "") +
                  "</li>"
                );
              })
              .join("") +
            "</ul>"
          : '<div class="apo-empty-state">No upload attached yet.</div>') +
        hint +
        errorMarkup +
        "</div>"
      );
    }

    return "";
  }

  function renderTemplate(block, state) {
    var contentNode = block.querySelector("[data-apo-content]");
    var totalNode = block.querySelector("[data-apo-total]");
    var summaryNode = block.querySelector("[data-apo-summary-lines]");
    var messageNode = block.querySelector("[data-apo-message]");
    var eyebrowNode = block.querySelector("[data-apo-eyebrow]");
    var headingNode = block.querySelector("[data-apo-heading]");
    var descriptionNode = block.querySelector("[data-apo-description]");

    if (!state.template) {
      if (contentNode) {
        contentNode.innerHTML =
          '<section class="apo-section">' +
          '<h3 class="apo-section-title">No template found</h3>' +
          '<p class="apo-section-copy">' +
          escapeHtml(block.dataset.emptyCopy || "No product options are assigned yet.") +
          "</p>" +
          "</section>";
      }

      if (summaryNode) {
        summaryNode.innerHTML = "";
      }

      if (messageNode) {
        messageNode.className = "apo-message apo-message--info";
        messageNode.textContent = block.dataset.supportCopy || "";
      }

      return;
    }

    if (eyebrowNode) {
      eyebrowNode.textContent = (state.preset && state.preset.previewLabel) || "ProductOption Pro";
    }

    if (headingNode) {
      headingNode.textContent = state.template.name;
    }

    if (descriptionNode) {
      descriptionNode.textContent = state.template.summary;
    }

    state.values = normalizeValues(state.template, state.values);

    var visibleFields = getVisibleFields(state.template, state.values);
    var currencyCode = getCurrencyCode(block, state.template);
    var totals = calculateTotals(
      state.template,
      state.values,
      getCurrentBasePrice(block, state),
    );

    if (contentNode) {
      contentNode.innerHTML = state.template.sections
        .map(function (section) {
          var sectionFields = visibleFields.filter(function (field) {
            return field.sectionId === section.id;
          });

          if (!sectionFields.length) {
            return "";
          }

          return (
            '<section class="apo-section">' +
            '<h3 class="apo-section-title">' +
            escapeHtml(section.title) +
            "</h3>" +
            '<p class="apo-section-copy">' +
            escapeHtml(section.description || "") +
            "</p>" +
            '<div class="apo-field-grid' +
            (section.layout === "single" ? " apo-field-grid--single" : "") +
            '">' +
            sectionFields
              .map(function (field) {
                return renderField(field, state, state.template);
              })
              .join("") +
            "</div>" +
            "</section>"
          );
        })
        .join("");
    }

    if (totalNode) {
      totalNode.textContent = formatCurrency(
        totals.total,
        currencyCode,
      );
    }

    if (summaryNode) {
      var lines = [
        {
          amount: totals.basePrice,
          label: "Base configuration",
        },
      ].concat(totals.adjustments);

      summaryNode.innerHTML = lines
        .map(function (line) {
          return (
            '<div class="apo-line"><span>' +
            escapeHtml(line.label) +
            "</span><span>" +
            escapeHtml(formatCurrency(line.amount, currencyCode)) +
            "</span></div>"
          );
        })
        .join("");
    }

    if (messageNode) {
      messageNode.className =
        "apo-message apo-message--" + (state.message.tone || "info");
      messageNode.textContent = state.message.text;
    }
  }

  function applyPreset(block, preset) {
    var tokens = (preset && preset.tokens) || {};

    block.style.setProperty("--apo-accent", tokens.accent || "#1457ff");
    block.style.setProperty("--apo-surface", tokens.surface || "#ffffff");
    block.style.setProperty("--apo-border", tokens.border || "#d9e1f2");
    block.style.setProperty("--apo-border-style", tokens.borderStyle || "solid");
    block.style.setProperty(
      "--apo-border-width",
      String(tokens.borderWidth || 1) + "px",
    );
    block.style.setProperty("--apo-text", tokens.text || "#172033");
    block.style.setProperty("--apo-subtle", tokens.subtleText || "#5b6780");
    block.style.setProperty("--apo-background", tokens.background || "#f5f7fb");
    block.style.setProperty(
      "--apo-button-background",
      tokens.buttonBackground || "#172033",
    );
    block.style.setProperty(
      "--apo-button-text",
      tokens.buttonText || "#ffffff",
    );
    block.style.setProperty(
      "--apo-field-background",
      tokens.fieldBackground || "#ffffff",
    );
    block.style.setProperty("--apo-font-family", tokens.fontFamily || "inherit");
    block.style.setProperty("--apo-font-size", String(tokens.fontSize || 15) + "px");
    block.style.setProperty("--apo-field-gap", String(tokens.fieldGap || 16) + "px");
    block.style.setProperty(
      "--apo-input-height",
      String(tokens.inputHeight || 48) + "px",
    );
    block.style.setProperty(
      "--apo-section-padding",
      String(tokens.sectionPadding || 20) + "px",
    );
    block.style.setProperty("--apo-radius", String(tokens.radius || 20) + "px");
    block.dataset.checkboxStyle = tokens.checkboxStyle || "classic";
    block.dataset.buttonStyle = tokens.buttonStyle || "solid";
  }

  function findProductForm(block) {
    var candidateRoots = [
      block.closest(".shopify-section"),
      block.closest("main"),
      document,
    ].filter(Boolean);
    var selectors = [
      'form[action*="/cart/add"]',
      'product-form form',
      'form[data-type="add-to-cart-form"]',
    ];

    for (var i = 0; i < candidateRoots.length; i += 1) {
      for (var j = 0; j < selectors.length; j += 1) {
        var match = candidateRoots[i].querySelector(selectors[j]);

        if (match) {
          return match;
        }
      }
    }

    return null;
  }

  function serializePropertyValue(field, state) {
    var value = state.values[field.id];

    if (field.type === "file" || field.type === "image") {
      return (state.uploads[field.id] || [])
        .map(function (item) {
          return item.name + (item.url ? ": " + item.url : "");
        })
        .join(" | ");
    }

    if (Array.isArray(value)) {
      return value.join(", ");
    }

    if (typeof value === "boolean") {
      return value ? "Yes" : "No";
    }

    if (value === undefined || value === null) {
      return "";
    }

    return String(value);
  }

  function syncLineItemProperties(block, state) {
    if (!state.template || !state.form) {
      return;
    }

    state.values = normalizeValues(state.template, state.values);

    var visibleFields = getVisibleFields(state.template, state.values);
    var currencyCode = getCurrencyCode(block, state.template);
    var totals = calculateTotals(
      state.template,
      state.values,
      getCurrentBasePrice(block, state),
    );
    var hiddenContainer = state.form.querySelector("[data-apo-hidden-properties]");

    if (!hiddenContainer) {
      hiddenContainer = document.createElement("div");
      hiddenContainer.hidden = true;
      hiddenContainer.setAttribute("data-apo-hidden-properties", "");
      state.form.appendChild(hiddenContainer);
    }

    var properties = [
      {
        name: "properties[_apo_template]",
        value: state.template.name,
      },
      {
        name: "properties[_apo_estimated_total]",
        value: formatCurrency(totals.total, currencyCode),
      },
      {
        name: "properties[_apo_price_delta]",
        value: String(
          Number((totals.total - totals.basePrice).toFixed(2)),
        ),
      },
      {
        name: "properties[_apo_currency]",
        value: currencyCode,
      },
      {
        name: "properties[_apo_template_handle]",
        value: state.template.slug || state.template.name,
      },
    ];

    visibleFields.forEach(function (field) {
      var serialized = serializePropertyValue(field, state);

      if (!serialized) {
        return;
      }

      properties.push({
        name: "properties[" + field.label + "]",
        value: serialized,
      });
    });

    hiddenContainer.innerHTML = properties
      .map(function (property) {
        return (
          '<input type="hidden" name="' +
          escapeHtml(property.name) +
          '" value="' +
          escapeHtml(property.value) +
          '">'
        );
      })
      .join("");
  }

  async function fetchTemplate(block) {
    var params = new URLSearchParams();

    params.set("productHandle", block.dataset.productHandle || "");
    params.set("productId", block.dataset.productId || "");
    params.set("productType", block.dataset.productType || "");
    params.set("templateSuffix", block.dataset.templateSuffix || "");
    params.set("collections", block.dataset.collections || "");

    var response = await fetch(
      (block.dataset.proxyPath || "/apps/advanced-product-options") +
        "?" +
        params.toString(),
      {
        headers: {
          Accept: "application/json",
        },
      },
    );

    if (!response.ok) {
      throw new Error("Template fetch failed.");
    }

    return response.json();
  }

  async function uploadFiles(block, state, field, files) {
    var uploads = [];
    var index;

    state.uploading[field.id] = true;
    state.message = {
      text: "Uploading files to Shopify...",
      tone: "info",
    };
    renderTemplate(block, state);

    try {
      for (index = 0; index < files.length; index += 1) {
        var file = files[index];
        var body = new FormData();

        body.append("fieldId", field.id);
        body.append("fieldLabel", field.label);
        body.append("file", file, file.name);
        body.append("kind", field.type === "image" ? "image" : "file");

        var response = await fetch(
          block.dataset.uploadPath || "/apps/advanced-product-options/upload",
          {
            body: body,
            method: "POST",
          },
        );
        var payload = await response.json();

        if (!response.ok || !payload.file) {
          throw new Error(payload.error || "Upload failed.");
        }

        uploads.push(payload.file);
      }

      state.uploads[field.id] = uploads;
      state.values[field.id] = normalizeValues(state.template, Object.assign({}, state.values, {
        [field.id]: files.map(function (fileItem) {
        return fileItem.name;
        }),
      }))[field.id];
      delete state.errors[field.id];
      state.message = {
        text: "Uploads saved and ready for cart submission.",
        tone: "success",
      };
    } catch (error) {
      state.uploads[field.id] = [];
      state.values[field.id] = [];
      state.errors[field.id] =
        error && error.message ? error.message : "Upload failed.";
      state.message = {
        text:
          "A file upload failed. Fix the issue and try again before adding to cart.",
        tone: "error",
      };
    } finally {
      delete state.uploading[field.id];
      syncLineItemProperties(block, state);
      renderTemplate(block, state);
    }
  }

  function bindProductForm(block, state) {
    if (!state.form || state.form.dataset.apoBound === "true") {
      return;
    }

    state.form.dataset.apoBound = "true";
    state.form.addEventListener("change", function (event) {
      var target = event.target;

      if (!target || target.name !== "id" || !state.template) {
        return;
      }

      syncLineItemProperties(block, state);
      renderTemplate(block, state);
    });

    state.form.addEventListener("submit", function (event) {
      if (!state.template) {
        return;
      }

      var errors = validateTemplate(state.template, state.values, state.uploads);

      if (Object.keys(state.uploading).length > 0) {
        event.preventDefault();
        state.message = {
          text: "Please wait for file uploads to finish before adding to cart.",
          tone: "error",
        };
        renderTemplate(block, state);
        return;
      }

      if (Object.keys(errors).length > 0) {
        event.preventDefault();
        state.errors = errors;
        state.message = {
          text:
            "A few visible fields still need attention before this item can be added to cart.",
          tone: "error",
        };
        renderTemplate(block, state);
        block.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      state.message = {
        text: "Configuration validated. Sending your selections to the cart.",
        tone: "success",
      };
      syncLineItemProperties(block, state);
      renderTemplate(block, state);
    });
  }

  function initProductOptions(block) {
    var state = {
      errors: {},
      form: findProductForm(block),
      message: {
        text: block.dataset.loadingCopy || "Loading saved configuration...",
        tone: "info",
      },
      preset: null,
      template: null,
      variantPrices: parseVariantPrices(block),
      uploading: {},
      uploads: {},
      values: {},
    };

    renderTemplate(block, state);

    fetchTemplate(block)
      .then(function (payload) {
        state.template = payload.template || null;
        state.preset = payload.preset || null;

        if (!state.template) {
          state.message = {
            text:
              block.dataset.emptyCopy ||
              "No product options are assigned to this product yet.",
            tone: "info",
          };
          renderTemplate(block, state);
          return;
        }

        applyPreset(block, state.preset);
        state.values = buildInitialValues(state.template);
        state.message = {
          text:
            state.form
              ? "Ready. Visible fields will sync into the native add to cart form."
              : "Template loaded, but no Shopify product form was detected nearby.",
          tone: state.form ? "success" : "error",
        };
        bindProductForm(block, state);
        syncLineItemProperties(block, state);
        renderTemplate(block, state);
      })
      .catch(function () {
        state.message = {
          text:
            "The ProductOption Pro app proxy could not be reached from this theme block.",
          tone: "error",
        };
        renderTemplate(block, state);
      });

    block.addEventListener("input", function (event) {
      if (!state.template) {
        return;
      }

      var target = event.target;
      var fieldId = target && target.getAttribute("data-field-id");

      if (!fieldId || target.type === "file" || target.type === "checkbox" || target.type === "radio") {
        return;
      }

      if (target.type === "number") {
        state.values[fieldId] = target.value === "" ? "" : Number(target.value);
      } else {
        state.values[fieldId] = target.value;
      }

      state.values = normalizeValues(state.template, state.values);

      delete state.errors[fieldId];
      syncLineItemProperties(block, state);
      renderTemplate(block, state);
    });

    block.addEventListener("change", function (event) {
      if (!state.template) {
        return;
      }

      var target = event.target;
      var fieldId = target && target.getAttribute("data-field-id");

      if (!fieldId) {
        return;
      }

      var field = state.template.fields.find(function (item) {
        return item.id === fieldId;
      });

      if (!field) {
        return;
      }

      if (target.type === "radio") {
        state.values[fieldId] = target.value;
      } else if (target.type === "checkbox") {
        var currentValues = Array.isArray(state.values[fieldId])
          ? state.values[fieldId].slice()
          : [];
        var choiceValue = target.getAttribute("data-choice-value") || target.value;

        if (target.checked && currentValues.indexOf(choiceValue) === -1) {
          currentValues.push(choiceValue);
        }

        if (!target.checked) {
          currentValues = currentValues.filter(function (item) {
            return item !== choiceValue;
          });
        }

        state.values[fieldId] = currentValues;
      } else if (target.type === "file") {
        var selectedFiles = Array.prototype.slice.call(target.files || []);

        if (
          field.validation &&
          field.validation.maxFiles !== undefined &&
          selectedFiles.length > field.validation.maxFiles
        ) {
          state.errors[fieldId] =
            "Upload up to " + field.validation.maxFiles + " file(s).";
          renderTemplate(block, state);
          return;
        }

        uploadFiles(block, state, field, selectedFiles);
        return;
      } else if (field.type === "select") {
        state.values[fieldId] = target.value;
      }

      state.values = normalizeValues(state.template, state.values);

      delete state.errors[fieldId];
      syncLineItemProperties(block, state);
      renderTemplate(block, state);
    });

    block.addEventListener("click", function (event) {
      if (!state.template) {
        return;
      }

      var target = event.target;

      if (!target || !target.hasAttribute("data-apo-toggle")) {
        return;
      }

      event.preventDefault();
      var fieldId = target.getAttribute("data-field-id");
      state.values[fieldId] = !state.values[fieldId];
      state.values = normalizeValues(state.template, state.values);
      delete state.errors[fieldId];
      syncLineItemProperties(block, state);
      renderTemplate(block, state);
    });
  }

  document
    .querySelectorAll("[data-advanced-product-options]")
    .forEach(initProductOptions);
})();
