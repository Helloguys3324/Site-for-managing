/**
 * hooks/usePermission.js — RBAC permission guard hook.
 *
 * Provides declarative permission checking in components.
 * Uses the centralized ROLE_PERMISSIONS from authStore.
 *
 * @example
 *   const { can, canAny, canAll } = usePermission();
 *   if (can("tender:create")) { ... }
 *   if (canAny(["tender:read", "plan:read"])) { ... }
 */

import { useAuthStore } from "@/stores/authStore";
import useUser from "@/utils/useUser";

export function usePermission() {
  const { hasPermission, hasRole } = useAuthStore();
  const { data: user } = useUser();

  return {
    /**
     * Check a single permission.
     * @param {string} permission — e.g. "tender:create"
     * @returns {boolean}
     */
    can: (permission) => hasPermission(permission),

    /**
     * Check if user has ANY of the given permissions.
     * @param {string[]} permissions
     * @returns {boolean}
     */
    canAny: (permissions) => permissions.some(p => hasPermission(p)),

    /**
     * Check if user has ALL of the given permissions.
     * @param {string[]} permissions
     * @returns {boolean}
     */
    canAll: (permissions) => permissions.every(p => hasPermission(p)),

    /**
     * Check if user has a specific role.
     * @param {string|string[]} roles
     * @returns {boolean}
     */
    isRole: (roles) => {
      const roleList = Array.isArray(roles) ? roles : [roles];
      return hasRole(roleList);
    },

    /**
     * Check if user is a manager (admin or procurement_officer).
     * @returns {boolean}
     */
    isManager: hasRole(["admin", "procurement_officer"]),

    /**
     * Check if user is admin.
     * @returns {boolean}
     */
    isAdmin: user?.role === "admin",

    /**
     * Current user role.
     * @returns {string|undefined}
     */
    role: user?.role,
  };
}

export default usePermission;
