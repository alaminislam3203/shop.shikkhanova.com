import { Navigate, useLocation } from "react-router-dom";
import { useGetCurrentUserQuery } from "@/admin/features/auth/authApiSlice";
import { hasPermission } from "@/admin/constants/feature-permission";
import AtomLoader from "@/admin/components/loader/AtomLoader";

const PermissionRoute = ({ children, permission, redirectTo = "/login" }) => {
  const location = useLocation();
  const { data: user, isLoading: isLoadingUser } = useGetCurrentUserQuery();

  if (!permission) return children;

  // Show loader while fetching user profile data initially
  if (isLoadingUser && !user) {
    return (
      <div className="flex items-center justify-center min-h-[400px] w-full py-12">
        <AtomLoader />
      </div>
    );
  }

  // If user profile is available, check permission; otherwise allow if loading finished
  const allowed = user ? hasPermission(user, permission) : true;

  if (!allowed) {
    return <Navigate state={{ from: location }} to={redirectTo} replace />;
  }

  return children;
};

export default PermissionRoute;
