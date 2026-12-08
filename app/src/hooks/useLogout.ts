import { useCallback } from "react";
import axios from "axios";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "@/config/apiConfig";
import { logout } from "@/lib/features/authenticationSlice";
import { logoutUser } from "@/lib/features/authSlice";
import { clearAccountCart } from "@/lib/features/cartSlice";
import { LOGOUT_ENDPOINTS, clearSession, getSession } from "@/lib/session";
import { confirmAction } from "@/lib/notify";

/**
 * Signs the current user out of whichever portal they are in:
 * revokes the refresh token on the server (best effort), clears auth storage
 * only (guest cart, wishlist and saved designs stay), resets Redux, navigates.
 *
 * Asks the user to confirm first (pass `{ confirm: false }` to skip, e.g. for
 * forced sign-outs). Resolves `true` if the user was signed out.
 */
export function useLogout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  return useCallback(
    async (redirectTo = "/", { confirm = true }: { confirm?: boolean } = {}): Promise<boolean> => {
      if (confirm) {
        const ok = await confirmAction({
          title: "Log out of your account?",
          description: "You'll need to sign in again to view your orders, profile and saved details. Items in your guest cart and wishlist stay on this device.",
          confirmLabel: "Log out",
          cancelLabel: "Stay signed in",
          destructive: true,
          tone: "logout",
        });
        if (!ok) return false;
      }
      const session = getSession();
      if (session?.role && session.refreshToken) {
        try {
          await axios.post(
            `${API_BASE_URL}${LOGOUT_ENDPOINTS[session.role]}`,
            { refresh_token: session.refreshToken },
            { headers: { Authorization: `Bearer ${session.token}` }, timeout: 5000 }
          );
        } catch {
          // Server unreachable or token already expired: still sign out locally.
        }
      }
      clearSession();
      dispatch(logout());
      dispatch(logoutUser());
      dispatch(clearAccountCart());
      navigate(redirectTo, { replace: true });
      return true;
    },
    [dispatch, navigate]
  );
}
