/**
 * stores/authStore.js — Zustand auth state.
 *
 * Caches the current user + role permissions so components don't
 * need to re-fetch on every render. Hydrated once on app mount
 * from the session endpoint.
 */

import { create } from "zustand";

const ROLE_PERMISSIONS = {
  admin: ["*"],
  procurement_officer: [
    "plan:create", "plan:read", "plan:update", "plan:submit_for_approval",
    "tender:create", "tender:read", "tender:update", "tender:publish", "tender:cancel",
    "offer:read",
    "evaluation:manage", "evaluation:read", "evaluation:finalize",
    "contract:create", "contract:read",
    "document:upload", "document:read",
    "report:read",
    "audit:read_own",
  ],
  evaluator: [
    "tender:read",
    "offer:read_assigned",
    "evaluation:score", "evaluation:read_own",
    "document:read_assigned",
    "audit:read_own",
  ],
  bidder: [
    "tender:read_published", "tender:search",
    "offer:create", "offer:read_own", "offer:update_own", "offer:submit", "offer:withdraw",
    "document:upload_own", "document:read_own",
    "contract:read_own",
    "notification:read_own",
  ],
  auditor: [
    "plan:read_all", "tender:read_all", "offer:read_all",
    "evaluation:read_all", "contract:read_all",
    "document:read_all",
    "audit:read_all",
    "report:read", "report:generate",
  ],
  contract_manager: [
    "tender:read", "offer:read",
    "contract:read", "contract:update", "contract:sign",
    "contract:milestone_manage",
    "document:upload", "document:read",
    "audit:read_own",
  ],
  viewer: [
    "tender:read_published",
    "plan:read",
  ],
};

/**
 * O(1) permission check with wildcard support.
 */
function checkPermission(role, permission) {
  const perms = ROLE_PERMISSIONS[role];
  if (!perms) return false;
  if (perms.includes("*")) return true;
  if (perms.includes(permission)) return true;
  const resource = permission.split(":")[0];
  return perms.includes(`${resource}:*`);
}

export const useAuthStore = create((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  setUser: (user) =>
    set({
      user,
      isAuthenticated: !!user,
      isLoading: false,
    }),

  clearUser: () =>
    set({
      user: null,
      isAuthenticated: false,
      isLoading: false,
    }),

  /**
   * Check if current user has a specific permission.
   * @param {string} permission — e.g. "tender:create"
   * @returns {boolean}
   */
  hasPermission: (permission) => {
    const { user } = get();
    if (!user?.role) return false;
    return checkPermission(user.role, permission);
  },

  /**
   * Check if current user's role is in the given list.
   * @param {string[]} roles
   * @returns {boolean}
   */
  hasRole: (roles) => {
    const { user } = get();
    return roles.includes(user?.role);
  },

  /**
   * Convenience: is the user a manager (admin or procurement_officer)?
   */
  get isManager() {
    return get().hasRole(["admin", "procurement_officer"]);
  },
}));

export { ROLE_PERMISSIONS, checkPermission };
export default useAuthStore;
