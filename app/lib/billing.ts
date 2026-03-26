export const STARTER_PLAN = "Starter plan";
export const SCALE_PLAN = "Scale plan";
export const BILLING_PLAN_NAMES = [STARTER_PLAN, SCALE_PLAN] as const;
export const BILLING_TEST_MODE = process.env.NODE_ENV !== "production";
