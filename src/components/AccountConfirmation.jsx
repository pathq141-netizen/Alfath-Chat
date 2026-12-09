import { FaCheckCircle, FaExclamationTriangle } from "react-icons/fa";
import { Link } from "react-router-dom";
import Heading from "./Heading";
import MainContainer from "./MainContainer";
import { useUser } from "../features/authentication/useUser";
import Loader from "./Loader";

const buttonClass =
  "inline-flex items-center gap-1 rounded-md bg-bgAccent px-4 py-2 font-bold text-textPrimary-dark dark:bg-bgAccent-dark";

function AccountConfirmation() {
  const { isLoading, isAuthenticated } = useUser();

  // Supabase puts the result of the email link in the URL hash
  const params = new URLSearchParams(window.location.hash.slice(1));
  const hasError = Boolean(params.get("error"));
  const errorCode = params.get("error_code");

  if (isLoading)
    return (
      <MainContainer>
        <Loader size="large" text="Loading" />
      </MainContainer>
    );

  // Link is invalid / expired / already used
  if (hasError && !isAuthenticated) {
    const isExpired = errorCode === "otp_expired";

    return (
      <MainContainer>
        <div className="flex max-w-lg flex-col items-center">
          <FaExclamationTriangle className="mb-4 text-4xl text-RedColor sm:text-5xl" />

          <Heading>
            {isExpired
              ? "This confirmation link is expired or already used"
              : params.get("error_description") || "Confirmation failed"}
          </Heading>

          <p className="mb-4 text-center opacity-60">
            {isExpired
              ? "If you already clicked the link once (or your email app opened it automatically), your account is probably confirmed. Try signing in with your email and password."
              : "The link might be incorrect, expired, or used already."}
          </p>

          <Link to="/signin" className={buttonClass}>
            Go to sign in
          </Link>
        </div>
      </MainContainer>
    );
  }

  // Success: email confirmed
  return (
    <MainContainer>
      <div className="flex max-w-lg flex-col items-center">
        <FaCheckCircle className="mb-4 text-4xl text-GreenColor sm:text-5xl" />

        <Heading>Your account is confirmed!</Heading>

        <p className="mb-4 text-center opacity-60">
          Thanks for verifying your email. You can start chatting now.
        </p>

        <Link to={isAuthenticated ? "/chat" : "/signin"} className={buttonClass}>
          {isAuthenticated ? "Continue to chat" : "Sign in"}
        </Link>
      </div>
    </MainContainer>
  );
}

export default AccountConfirmation;
