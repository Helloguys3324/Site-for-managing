import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { buildQueryString } from "@/lib/utils";

export function useOffers(filters = {}) {
  return useQuery({
    queryKey: ["offers", filters],
    queryFn: async () => {
      const res = await fetch(`/api/offers${buildQueryString(filters)}`);
      if (!res.ok) throw new Error("Failed to fetch offers");
      return res.json();
    },
  });
}

export function useOffer(id) {
  return useQuery({
    queryKey: ["offer", id],
    queryFn: async () => {
      const res = await fetch(`/api/offers/${id}`);
      if (!res.ok) throw new Error("Failed to fetch offer");
      return res.json();
    },
    enabled: !!id,
  });
}

export function useCreateOffer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data) => {
      const res = await fetch("/api/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok)
        throw new Error((await res.json()).error || "Failed to create offer");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["offers"] }),
  });
}

export function useOfferAction(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (action) => {
      const res = await fetch(`/api/offers/${id}`, {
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
      qc.invalidateQueries({ queryKey: ["offer", id] });
      qc.invalidateQueries({ queryKey: ["offers"] });
    },
  });
}

export function useUpdateOfferPrice(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (total_price) => {
      const res = await fetch(`/api/offers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ total_price }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["offer", id] }),
  });
}

export function useTenderOffers(tenderId) {
  return useQuery({
    queryKey: ["tender-offers", tenderId],
    queryFn: async () => {
      const res = await fetch(`/api/tenders/${tenderId}/offers`);
      if (!res.ok) throw new Error("Failed to fetch offers");
      return res.json();
    },
    enabled: !!tenderId,
  });
}
