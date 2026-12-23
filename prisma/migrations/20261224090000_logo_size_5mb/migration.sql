-- The app accepts stored logos up to 5 MB (lib/branding MAX_LOGO_BYTES,
-- raised in PR #17 with browser-side shrinking); the original check still
-- capped the column at 256 KB, so logos between the two limits failed with
-- a raw constraint error. Align the database with the app limit.
ALTER TABLE "organizationBranding"
    DROP CONSTRAINT "organizationBranding_logo_check",
    ADD CONSTRAINT "organizationBranding_logo_check" CHECK (
        ("logo" IS NULL AND "logoType" IS NULL AND "logoHash" IS NULL)
        OR ("logo" IS NOT NULL AND octet_length("logo") <= 5242880
            AND "logoType" IN ('image/png', 'image/jpeg') AND "logoHash" ~ '^[0-9a-f]{16}$'));
