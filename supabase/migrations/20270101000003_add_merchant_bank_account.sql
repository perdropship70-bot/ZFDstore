/*
# Add single merchant bank settlement account configuration to platform_settings

All payments (Payme, Click, Uzum Bank, and B2B bank transfers) settle into ONE
officially opened legal bank account (20-digit H/r, MFO, STIR, OKED).
Secret keys NEVER live in this table — only public Merchant IDs.
*/

ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS bank_account jsonb NOT NULL DEFAULT '{
  "legalName": "\"QURILISHBOZOR\" MChJ",
  "bankName": "Kapitalbank ATB",
  "accountNumber": "20208000900000001234",
  "mfo": "00444",
  "stir": "309123456",
  "oked": "47520",
  "paymeMerchantId": "",
  "clickMerchantId": "",
  "clickServiceId": "",
  "uzumMerchantId": "",
  "mode": "test"
}'::jsonb;
