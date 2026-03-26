use super::schema;
use shopify_function::prelude::*;
use shopify_function::scalars::Decimal;
use shopify_function::Result;

fn parse_decimal(value: Option<String>) -> Option<f64> {
    value.and_then(|raw| raw.parse::<f64>().ok())
}

#[shopify_function]
fn cart_transform_run(
    input: schema::cart_transform_run::CartTransformRunInput,
) -> Result<schema::CartTransformRunResult> {
    let operations = input
        .cart()
        .lines()
        .iter()
        .filter_map(|line| {
            let delta = parse_decimal(
                line.attribute()
                    .and_then(|attribute| attribute.value().map(|value| value.to_string())),
            )
                .unwrap_or(0.0);

            if delta.abs() < f64::EPSILON {
                return None;
            }

            let current_amount = parse_decimal(Some(
                line.cost()
                    .amount_per_quantity()
                    .amount()
                    .to_string(),
            ))
                .unwrap_or(0.0);
            let updated_amount = Decimal((current_amount + delta).max(0.0));

            Some(schema::Operation::LineUpdate(schema::LineUpdateOperation {
                    cart_line_id: line.id().to_owned(),
                    image: None,
                    price: Some(schema::LineUpdateOperationPriceAdjustment {
                        adjustment:
                            schema::LineUpdateOperationPriceAdjustmentValue::FixedPricePerUnit(
                                schema::LineUpdateOperationFixedPricePerUnitAdjustment {
                                    amount: updated_amount,
                                },
                            ),
                    }),
                    title: None,
                }))
        })
        .collect();

    let no_changes = schema::CartTransformRunResult { operations };

    Ok(no_changes)
}
