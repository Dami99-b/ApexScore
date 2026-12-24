import { useCallback, useEffect, useState } from "react";
import { getAuthStatus } from "@/lib/authStatus";

export const useAuthStatus = () => {
  const [state, setState] = useState<"checking" | "online" | "offline">("checking");
  const [google, setGoogle] = useState(false);

  const check = useCallback(async () => {
    setState("checking");
    const status = await getAuthStatus();
    setGoogle(status.google);
    setState(status.online ? "online" : "offline");
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  return { state, google, check };
};
