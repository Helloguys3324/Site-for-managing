import * as React from 'react';
import { useSession } from "@auth/create/react";

const useUser = () => {
  const { data: session, status, update } = useSession();
  const user = session?.user ?? null;

  const refetchUser = React.useCallback(() => {
    if (update) {
      update();
    }
  }, [update]);

  // Demo Mode override
  if (typeof window !== "undefined" && window.location.hostname === "localhost") {
    const demoUser = { id: "demo-1", name: "ProcureNet Admin", email: "admin@procurenet.eu", role: "admin", org_id: "org-1", image: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin" };
    return { user: demoUser, data: demoUser, loading: false, refetch: () => {} };
  }

  return {
    user,
    data: user,
    loading: status === 'loading' || (status === 'authenticated' && !user),
    refetch: refetchUser
  };
};

export { useUser };

export default useUser;