import { defineConfig } from "@neon/config/v1";

/**
 * Neon project policy for Jagruti Foods.
 *
 * `neon config apply` enables Managed Better Auth on every branch and creates
 * the two private object-storage buckets. Apply this before running
 * `npm run db:migrate` so the auth foreign keys and image uploads work.
 */
export default defineConfig({
  auth: true,
  buckets: {
    "product-images": { access: "private" },
    "brand-assets": { access: "private" },
  },
});
