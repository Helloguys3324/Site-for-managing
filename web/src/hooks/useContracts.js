import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { buildQueryString } from "@/lib/utils";

export function useContracts(filters = {}) {
  return useQuery({
    queryKey: ["contracts", filters],
    queryFn: async () => {
      const res = await fetch(`/api/contracts${buildQueryString(filters)}`);
      if (!res.ok) throw new Error("Failed to fetch contracts");
      return res.json();
    },
  });
}

export function useContract(id) {
  return useQuery({
    queryKey: ["contract", id],
    queryFn: async () => {
      const res = await fetch(`/api/contracts/${id}`);
      if (!res.ok) throw new Error("Failed to fetch contract");
      return res.json();
    },
    enabled: !!id,
  });
}

export function useContractAction(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (action) => {
      const res = await fetch(`/api/contracts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error((await res.json()).error || `Action failed`);
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["contract", id] });
      qc.invalidateQueries({ queryKey: ["contracts"] });
    },
  });
}

export function useAddMilestone(contractId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data) => {
      const res = await fetch(`/api/contracts/${contractId}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok)
        throw new Error((await res.json()).error || "Failed to add milestone");
      return res.json();
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["contract", contractId] }),
  });
}

export function useUpdateMilestone(contractId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ milestoneId, ...data }) => {
      const res = await fetch(
        `/api/contracts/${contractId}/milestones?milestone_id=${milestoneId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
      );
      if (!res.ok) throw new Error("Failed to update milestone");
      return res.json();
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["contract", contractId] }),
  });
}

export function useCreateContract() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data) => {
      const res = await fetch("/api/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok)
        throw new Error(
          (await res.json()).error || "Failed to create contract",
        );
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["contracts"] }),
  });
}
