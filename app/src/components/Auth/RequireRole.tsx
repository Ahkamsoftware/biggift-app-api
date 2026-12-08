import { useEffect, type ReactNode } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logout } from "@/lib/features/authenticationSlice";
import { logoutUser } from "@/lib/features/authSlice";
import { toast } from "@/hooks/use-toast";
import {
  SESSION_EXPIRED_EVENT,
  getRole,
  loginUrl,
  type Role,
} from "@/lib/session";

interface RequireRoleProps {
  /** Roles allowed through. The first one decides which login page to show. */
  roles: Role[];
  children?: ReactNode;
}

/**
 * Renders children (or nested routes) only for a signed-in user with one of
 * `roles`. Anyone else goes to that portal's login page, which brings them
 * back here afterwards via `?next=`.
 */
export function RequireRole({ roles, children }: RequireRoleProps) {
  const location = useLocation();
  const role = getRole();

  if (!role || !roles.includes(role)) {
    const next = location.pathname + location.search + location.hash;
    return <Navigate to={loginUrl(roles[0], next)} replace />;
  }
  return <>{children ?? <Outlet />}</>;
}

const PROTECTED_PREFIXES: Array<[string, Role]> = [
  ["/admin", "admin"],
  ["/client-admin", "vendor"],
  ["/client-employee", "employee"],
  ["/orders", "customer"],
  ["/profile", "customer"],
  ["/dashboard", "customer"],
];

/**
 * Listens for the API client's "session expired" signal: clears Redux auth
 * state and, if the user is on a protected page, sends them to sign in again.
 * Mount once inside the router.
 */
export function SessionExpiryHandler() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onExpired = (e: Event) => {
      const expiredRole = (e as CustomEvent<{ role: Role | null }>).detail?.role ?? null;
      dispatch(logout());
      dispatch(logoutUser());
      toast({
        title: "Session expired",
        description: "Please sign in again to continue.",
        variant: "destructive",
      });
      const path = window.location.pathname;
      const match = PROTECTED_PREFIXES.find(([p]) => path === p || path.startsWith(p + "/"));
      if (match) {
        const role = expiredRole ?? match[1];
        navigate(loginUrl(role, path + window.location.search), { replace: true });
      }
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [dispatch, navigate, location.key]);

  return null;
}
