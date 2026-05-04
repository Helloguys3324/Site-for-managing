import * as React from 'react';
import { useSession } from "@auth/create/react";


const useUser = () => {
  const { data: session, status } = useSession();
  const id = session?.user?.id

  const [user, setUser] = React.useState(session?.user ?? null);

  const fetchUser = React.useCallback(async (session) => {
  return session?.user;
}, [])

  const refetchUser = React.useCallback(() => {
    if(process.env.NEXT_PUBLIC_CREATE_ENV === "PRODUCTION") {
      if (id) {
        fetchUser(session).then(setUser);
      } else {
        setUser(null);
      }
    }
  }, [fetchUser, id])

  React.useEffect(refetchUser, [refetchUser]);

  // Demo Mode override
  if (typeof window !== "undefined" && window.location.hostname === "localhost") {
    if (localStorage.getItem("mock_logged_out") === "true") {
      return { user: null, data: null, loading: false, refetch: () => {} };
    }
    const demoUser = { id: "demo-1", name: "ProcureNet Admin", email: "admin@procurenet.eu", role: "admin", org_id: "org-1", image: "https://api.dicebear.com/7.x/avataaars/svg?seed=admin" };
    return { user: demoUser, data: demoUser, loading: false, refetch: () => {} };
  }

  if (process.env.NEXT_PUBLIC_CREATE_ENV !== "PRODUCTION") {
    return { user, data: session?.user || null, loading: status === 'loading', refetch: refetchUser };
  }
  return { user, data: user, loading: status === 'loading' || (status === 'authenticated' && !user), refetch: refetchUser };
};

export { useUser }

export default useUser;