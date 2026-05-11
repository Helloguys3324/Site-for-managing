/**
 * MTender Integration — Module index.
 * Re-exports all MTender modules for clean imports.
 *
 * Usage:
 *   import { listTenders, getTender, translateStatus } from "@/lib/mtender";
 */

// Repository (main interface for app consumption)
export {
  listTenders,
  getTender,
  getDashboardStats,
  searchTenders,
  getHealth,
  isMTenderEnabled,
} from "./repository.js";

// OCDS Mapper
export {
  mapReleasePackage,
  mapCompiledRelease,
  mapListItem,
  mapListItems,
} from "./ocds-mapper.js";

// Status Translator
export {
  translateStatus,
  toProcurenetStatus,
  getStatusLabel,
  getPhase,
  getStatusBadgeClass,
  getProcurementMethodLabel,
  getCategoryLabel,
  STATUS_MAP,
  OCDS_STATUS_BADGE_CLASSES,
  PROCUREMENT_METHOD_LABELS,
  CATEGORY_LABELS,
} from "./status-translator.js";

// MTender HTTP Client
export {
  fetchTenderList,
  fetchTenderDetail,
  fetchAllPages,
  fetchRecentTenders,
  healthCheck,
  clearCache,
  MTenderError,
} from "./mtender-client.js";
