import type { api as generatedApi } from "@convex/_generated/api";
import { anyApi } from "convex/server";

// Keep the generated API import type-only. Metro does not currently resolve the
// repo-level Convex generated runtime file from apps/mobile, while `anyApi` is
// the same runtime proxy exported by Convex's generated API module.
export const api = anyApi as unknown as typeof generatedApi;
