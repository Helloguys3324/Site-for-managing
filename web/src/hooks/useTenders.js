import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { buildQueryString } from "@/lib/utils";

/**
 * useTenders — fetch paginated/filtered list of tenders.
 * Supports both traditional page-based and MTender offset-based pagination.
 */
export function useTenders(filters = {}, options = {}) {
  return useQuery({
    queryKey: ["tenders", filters],
    queryFn: async () => {
      const res = await fetch(`/api/tenders${buildQueryString(filters)}`);
      if (!res.ok) throw new Error("Failed to fetch tenders");
      return res.json(); // { items: [], total, offset?, source? }
    },
    ...options,
  });
}

/**
 * useInfiniteTenders — infinite scrolling / "Load More" support
 * for MTender's offset-based pagination.
 */
export function useInfiniteTenders(filters = {}, options = {}) {
  return useInfiniteQuery({
    queryKey: ["tenders-infinite", filters],
    queryFn: async ({ pageParam }) => {
      const params = { ...filters };
      if (pageParam) params.offset = pageParam;
      const res = await fetch(`/api/tenders${buildQueryString(params)}`);
      if (!res.ok) throw new Error("Failed to fetch tenders");
      return res.json();
    },
    initialPageParam: null,
    getNextPageParam: (lastPage) => lastPage.offset || undefined,
    ...options,
  });
}

/**
 * useTender — fetch a single tender by ID (or OCID for MTender).
 */
export function useTender(id) {
  return useQuery({
    queryKey: ["tender", id],
    queryFn: async () => {
      const res = await fetch(`/api/tenders/${encodeURIComponent(id)}`);
      if (!res.ok) throw new Error("Failed to fetch tender");
      return res.json();
    },
    enabled: !!id,
  });
}

/**
 * useCreateTender — POST /api/tenders
 */
export function useCreateTender() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data) => {
      const res = await fetch("/api/tenders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok)
        throw new Error((await res.json()).error || "Failed to create tender");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tenders"] }),
  });
}

/**
 * useTenderAction — PATCH /api/tenders/:id with { action }
 */
export function useTenderAction(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (action) => {
      const res = await fetch(`/api/tenders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok)
        throw new Error(
          (await res.json()).error || `Action '${action}' failed`,
        );
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tender", id] });
      qc.invalidateQueries({ queryKey: ["tenders"] });
    },
  });
}

/**
 * useTenderLots — fetch lots for a tender.
 */
export function useTenderLots(tenderId) {
  return useQuery({
    queryKey: ["tender-lots", tenderId],
    queryFn: async () => {
      const res = await fetch(`/api/tenders/${tenderId}/lots`);
      if (!res.ok) throw new Error("Failed to fetch lots");
      return res.json(); // { items: [] }
    },
    enabled: !!tenderId,
  });
}

/**
 * useTenderCriteria — fetch evaluation criteria for a tender.
 */
export function useTenderCriteria(tenderId) {
  return useQuery({
    queryKey: ["tender-criteria", tenderId],
    queryFn: async () => {
      const res = await fetch(`/api/tenders/${tenderId}/criteria`);
      if (!res.ok) throw new Error("Failed to fetch criteria");
      return res.json(); // { items: [] }
    },
    enabled: !!tenderId,
  });
}
