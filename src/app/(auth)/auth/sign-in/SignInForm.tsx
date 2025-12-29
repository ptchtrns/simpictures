"use client";

import {
  useState,
  useEffect,
  useRef,
  useActionState,
  ChangeEvent,
} from "react";
import { signIn } from "@/app/actions/auth/signIn";

import {
  faUser,
  faKey,
  faRightToBracket,
} from "@fortawesome/free-solid-svg-icons";
import Input from "@/components/common/Input";
import { ThemedLink } from "@/components/common/ThemedLink";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import FormMessage from "@/components/common/FormMessage";
import { useSearchParams } from "next/navigation";
import AuthBackButton from "../AuthBackButton";
import { Button } from "@/components/common/Button";
import { useRouter } from "next/navigation";
import handleSubmit from "@/lib/utils/submitWrapper";

const initialState = {
  message: "",
  captcha: "",
  username: "",
  password: "",
};

export default function SignInForm() {
  const [state, formAction, isPending] = useActionState(signIn, initialState);
  const hcaptchaRef = useRef<HCaptcha>(null);
  const [platformValue] = useState(() => {
    if (window.navigator.userAgentData) {
      const brands = window.navigator.userAgentData.brands;
      const browser = brands?.map(b => b.brand).join(", ") ?? "Unknown browser";
      const platform = window.navigator.userAgentData.platform ?? "unknown platform";
      return `${browser}, ${platform}`;
    }
    return navigator.userAgent ?? "Unknown";
  });
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState(searchParams.get("user") ?? "");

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
        <Input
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
        <Input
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
          <ThemedLink className="text-md" href="/auth/password-reset" withIcon>
            Forgot your password?
          </ThemedLink>
        </div>
        <div>
          {state.captcha && (
            <>
              <div className="mb-4">
                <label className="block mb-2">
                  Confirm you are human
                  <span className="dark:text-sp-red-400 text-sp-red-400">*</span>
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
          <Button
            icon={faRightToBracket}
            text={isPending ? "Loading..." : "Log in"}
            submit
            variant="blue"
            className="mt-6 w-full"
            disabled={isPending}
          />
        </div>
      </form>
    </>
  );
}
