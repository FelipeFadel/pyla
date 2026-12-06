-- Planos padrão do Premium. ON CONFLICT: se o admin já cadastrou o plano
-- (mesmo nameKey), não altera nada, inclusive o preço.
INSERT INTO "Plan" ("id", "name", "nameKey", "priceCents", "active", "updatedAt") VALUES
    (gen_random_uuid()::text, 'Premium mensal', 'premium mensal', 1990, true, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Premium anual', 'premium anual', 19900, true, CURRENT_TIMESTAMP)
ON CONFLICT ("nameKey") DO NOTHING;
