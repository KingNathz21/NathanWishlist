-- Optional public retailer voucher code; existing wishes remain unchanged.
ALTER TABLE wishlist_items ADD COLUMN discount_code TEXT NOT NULL DEFAULT '';
