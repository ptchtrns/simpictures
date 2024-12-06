"use client";

import {
  useState,
  useEffect,
  useRef,
  useActionState,
  ChangeEvent,
} from "react";
import { useFormStatus } from "react-dom";
import { signIn } from "@/app/actions/auth/signIn";

import {
  faUser,
  faKey,
  faRightToBracket,
} from "@fortawesome/free-solid-svg-icons";
import StyledInput from "@/app/components/styledComponents/StyledInput";
import { StyledLink } from "@/app/components/styledComponents/StyledLink";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import FormMessage from "@/app/components/FormMessage";
import { useSearchParams } from "next/navigation";
import AuthBackButton from "../AuthBackButton";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { useRouter } from "next/navigation";
import handleSubmit from "@/lib/submitWrapper";

const initialState = {
  message: "",
  captcha: "",
  username: "",
  password: "",
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <StyledButton
      icon={faRightToBracket}
      text={pending ? "Loading..." : "Sign in"}
      submit
      buttonClassName="btn-blue"
      className="text-white mt-6"
      disabled={pending}
    />
  );
}

export default function SignInForm() {
  const [state, formAction] = useActionState(signIn, initialState);
  const hcaptchaRef = useRef<HCaptcha>(null);
  const [platformValue, setPlatformValue] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState(searchParams.get("user") ?? "");

  useEffect(() => {
    if (window.navigator.userAgentData) {
      const browser =
        window.navigator.userAgentData.brands?.[0]?.brand ?? "Unknown browser";
      const platform =
        window.navigator.userAgentData.platform ?? "unknown platform";
      setPlatformValue(browser + ", " + platform);
    } else {
      // Set a default value for platformInput if necessary
      setPlatformValue("Unknown");
    }
  }, []);

  useEffect(() => {
    if (hcaptchaRef.current) {
      hcaptchaRef.current.resetCaptcha();
    }
    if (state.message === "success") router.push("/member/" + user);
  }, [state, router, user]);

  return (
    <>
      <AuthBackButton href="/auth/" />
      <h1 className="text-3xl font-extrabold block mb-2">Already a member?</h1>
      <span className="text-base font-normal block mb-6">
        Sign in to access all of the features. We&apos;re thrilled to have you
        back!
      </span>
      <form
        onSubmit={(e) => {
          handleSubmit(e, formAction);
        }}
      >
        <input
          type="hidden"
          id="platform"
          name="platform"
          defaultValue={platformValue}
          required
        />
        <StyledInput
          icon={faUser}
          type="text"
          placeholder="Username"
          id="usernameLogin"
          name="username"
          defaultValue={user}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setUser(e.target.value)
          }
          required={true}
          maxLength={100}
          message={state?.username}
          label="Username or e-mail"
        />
        <StyledInput
          icon={faKey}
          type="password"
          placeholder="Password"
          id="passwordLogin"
          name="password"
          required={true}
          maxLength={100}
          message={state?.password}
          label="Password"
        />
        <div>
          <StyledLink className="text-md" href="/auth/password-reset" withIcon>
            Forgot your password?
          </StyledLink>
        </div>
        <div>
          {state.captcha && (
            <>
              <div className="mb-4">
                <label className="block mb-2">
                  Confirm you are human
                  <span className="text-color-warning">*</span>
                </label>
                <HCaptcha
                  sitekey={process.env.NEXT_PUBLIC_HCAPTCHA_SITEKEY ?? ""}
                  ref={hcaptchaRef}
                />
                <FormMessage>{state.captcha}</FormMessage>
              </div>
            </>
          )}
          <FormMessage>{state.message}</FormMessage>
          <SubmitButton />
        </div>
      </form>
    </>
  );
}
