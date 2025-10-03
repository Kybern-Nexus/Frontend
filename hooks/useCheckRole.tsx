import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { getUserRole } from "@/utils/auth";

/**
 * @param {string} requiredRole 
 * @param {string} noRoleMessage 
 * @param {string} wrongRoleMessage 
 */
export const useCheckRole = (
  requiredRole: string,
  noRoleMessage: string,
  wrongRoleMessage: string
) => {
  const router = useRouter();

  useEffect(() => {
    const role = getUserRole();

    if (!role) {
      toast.error(noRoleMessage);
      router.push("/sign-up");
      return;
    }

    if (role !== requiredRole) {
      toast.error(wrongRoleMessage);
      router.push("/");
    }
  }, [router, requiredRole, noRoleMessage, wrongRoleMessage]);
};
