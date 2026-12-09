import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { APP_NAME } from "../config";

function MainWrapper({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const pathMatch = /^\/m\/[^/]+$/; // Regex to match /m/{id} where {id} is any non-empty string
    if (!pathMatch.test(location.pathname)) {
      document.title = APP_NAME;
    }
  }, [location]);

  // Safety net: if Supabase sends the confirmation result to "/" instead of
  // "/account-confirmation", forward it (keeping the hash) to the right page.
  useEffect(() => {
    const { pathname, hash } = location;
    if (
      pathname === "/" &&
      (hash.includes("error_code=") || hash.includes("type=signup"))
    ) {
      navigate(`/account-confirmation${hash}`, { replace: true });
    }
  }, [location, navigate]);

  return children;
}

export default MainWrapper;
