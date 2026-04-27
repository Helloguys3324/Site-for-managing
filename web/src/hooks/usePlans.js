import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { buildQueryString } from "@/lib/utils";

export function usePlans(filters = {}) {
  return useQuery({
    queryKey: ["plans", filters],
    queryFn: async () => {
      const res = await fetch(`/api/plans${buildQueryString(filters)}`);
      if (!res.ok) throw new Error("Failed to fetch plans");
      return res.json();
    },
  });
}

export function usePlan(id) {
  return useQuery({
    queryKey: ["plan", id],
    queryFn: async () => {
      const res = await fetch(`/api/plans/${id}`);
      if (!res.ok) throw new Error("Failed to fetch plan");
      return res.json();
    },
    enabled: !!id,
  });
}

export function useCreatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data) => {
      const res = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok)
        throw new Error((await res.json()).error || "Failed to create plan");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["plans"] }),
  });
}

export function usePlanAction(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (action) => {
      const res = await fetch(`/api/plans/${id}`, {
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
      qc.invalidateQueries({ queryKey: ["plan", id] });
      qc.invalidateQueries({ queryKey: ["plans"] });
    },
  });
}

export function useAddPlanItem(planId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (item) => {
      const res = await fetch(`/api/plans/${planId}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      if (!res.ok)
        throw new Error((await res.json()).error || "Failed to add item");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["plan", planId] }),
  });
}

export function useDeletePlanItem(planId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (itemId) => {
      const res = await fetch(`/api/plans/${planId}/items?item_id=${itemId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete item");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["plan", planId] }),
  });
}
