import * as React from 'react';
import { useSession } from "@auth/create/react";


const useUser = () => {
  const { data: session, status } = useSession();

  // Demo Mode override
  if (typeof window !== "undefined" && window.location.hostname === "localhost") {
    const demoUser = { id: "demo-1", name: "ProcureNet Admin", email: "admin@procurenet.eu", role: "admin", org_id: "org-1", image: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin" };
    return { user: demoUser, data: demoUser, loading: false, refetch: () => {} };
  }

  const user = session?.user || null;
  const loading = status === 'loading';

  return { user, data: user, loading, refetch: () => {} };
};

export { useUser }

export default useUser;