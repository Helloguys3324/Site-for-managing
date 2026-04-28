import * as React from 'react';
import { useSession } from "@auth/create/react";


const useUser = () => {
  const { data: session, status } = useSession();
  const user = session?.user ?? null;

  // Demo Mode override
  if (typeof window !== "undefined" && window.location.hostname === "localhost") {
    const demoUser = { id: "demo-1", name: "ProcureNet Admin", email: "admin@procurenet.eu", role: "admin", org_id: "org-1", image: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin" };
    return { user: demoUser, data: demoUser, loading: false, refetch: () => {} };
  }

  if (process.env.NEXT_PUBLIC_CREATE_ENV !== "PRODUCTION") {
    return { user, data: user, loading: status === 'loading', refetch: () => {} };
  }
  return { user, data: user, loading: status === 'loading' || (status === 'authenticated' && !user), refetch: () => {} };
};

export { useUser }

export default useUser;