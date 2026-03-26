-- Remove any payment gateways that still have a NULL webhook secret
-- (they cannot process payments anyway — webhook verification would fail)
DELETE FROM payment_gateways WHERE webhook_secret_encrypted IS NULL;

-- Make the column NOT NULL
ALTER TABLE payment_gateways ALTER COLUMN webhook_secret_encrypted SET NOT NULL;
