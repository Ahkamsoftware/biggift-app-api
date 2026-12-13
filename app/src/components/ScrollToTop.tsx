import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { scrollForLocation } from "@/motion/scroll";

/**
 * Scroll reset for routes outside AppLayout (admin and client-admin portals).
 * AppLayout pages reset scroll themselves once the outgoing page has faded
 * (RouteTransition), so jumping here would scroll the old page mid-fade.
 */
export default function ScrollToTop() {
    const { pathname, hash } = useLocation();

    useEffect(() => {
        if (pathname.startsWith("/admin") || pathname.startsWith("/client-admin")) {
            scrollForLocation(hash);
        }
    }, [pathname, hash]);

    return null;
}
