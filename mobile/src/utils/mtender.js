import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

function buildQueryString(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const query = search.toString();
  return query ? `?${query}` : '';
}

async function request(path, params = {}) {
  const response = await fetch(`${path}${buildQueryString(params)}`);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error || `Request failed: ${response.status}`);
  }
  return body;
}

export async function fetchMtenderTenders(filters = {}) {
  return request('/api/tenders', filters);
}

export async function fetchMtenderTender(ocid) {
  if (!ocid) {
    throw new Error('ocid is required');
  }
  return request(`/api/tenders/${encodeURIComponent(ocid)}`);
}

export async function fetchMtenderDashboard() {
  return request('/api/dashboard');
}

export async function searchMtenderTenders(query) {
  return request('/api/search', { q: query, type: 'tenders' });
}

export const mtenderQueryKeys = {
  tenders: (filters = {}) => ['mtender', 'tenders', filters],
  tendersInfinite: (filters = {}) => ['mtender', 'tenders-infinite', filters],
  tender: (ocid) => ['mtender', 'tender', ocid],
  dashboard: ['mtender', 'dashboard'],
  search: (query) => ['mtender', 'search', query],
};

export function useMtenderTenders(filters = {}, options = {}) {
  return useQuery({
    queryKey: mtenderQueryKeys.tenders(filters),
    queryFn: () => fetchMtenderTenders(filters),
    retry: 1,
    ...options,
  });
}

export function useMtenderTendersInfinite(filters = {}, options = {}) {
  return useInfiniteQuery({
    queryKey: mtenderQueryKeys.tendersInfinite(filters),
    queryFn: ({ pageParam }) =>
      fetchMtenderTenders({
        ...filters,
        offset: pageParam || undefined,
      }),
    initialPageParam: null,
    getNextPageParam: (lastPage) => lastPage?.offset || undefined,
    retry: 1,
    ...options,
  });
}

export function useMtenderTender(ocid, options = {}) {
  return useQuery({
    queryKey: mtenderQueryKeys.tender(ocid),
    queryFn: () => fetchMtenderTender(ocid),
    enabled: !!ocid,
    retry: 1,
    ...options,
  });
}

export function useMtenderDashboard(options = {}) {
  return useQuery({
    queryKey: mtenderQueryKeys.dashboard,
    queryFn: fetchMtenderDashboard,
    retry: 1,
    ...options,
  });
}

export function useMtenderTenderSearch(query, options = {}) {
  return useQuery({
    queryKey: mtenderQueryKeys.search(query),
    queryFn: () => searchMtenderTenders(query),
    enabled: Boolean(query && query.trim()),
    retry: 1,
    ...options,
  });
}
