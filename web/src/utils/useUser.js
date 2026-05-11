import * as React from 'react';

const useUser = () => {
  const [user, setUser] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  const refetchUser = React.useCallback(async ({ signal } = {}) => {
    setLoading(true);
    try {
      const response = await fetch("/api/security/me", { credentials: "include", signal });
      const data = await response.json();
      if (signal?.aborted) return;
      setUser(data.user || null);
    } catch (err) {
      if (err?.name === "AbortError") return;
      setUser(null);
    } finally {
      if (signal?.aborted) return;
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const controller = new AbortController();
    refetchUser({ signal: controller.signal });
    return () => controller.abort();
  }, [refetchUser]);

  return { user, data: user, loading, refetch: refetchUser };
};

export { useUser };

export default useUser;
