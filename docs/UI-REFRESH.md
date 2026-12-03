# myStore UI refresh

## What changed
- Updated the application shell with a warm neutral palette, darker navigation rail, softer surfaces, and more consistent spacing.
- Reworked the product management list into a responsive image-led catalog grid while preserving edit, delete, status, stock, and pagination actions.
- Added product photography to cashier selection cards.
- Added a product showcase to the public landing page.
- Kept the existing POS, authentication, role checks, inventory, transactions, reports, and API flows unchanged.

## Product image behavior
Product images are currently selected automatically from the product name/category in `components/produk/ProductVisual.tsx`.
The photos are served from Unsplash image URLs, so the browser needs an internet connection to display them. This visual-only mapping does not add an image field to the database and does not change product create/edit forms. If the store needs custom per-product photos later, the next step is adding an image URL/upload field to the product model and management form.
