"use client";

import {
  useState,
  useEffect,
  useRef,
  useActionState,
  ChangeEvent,
} from "react";
import { signUp } from "@/app/actions/auth/signUp";
import {
  faUser,
  faKey,
  faEnvelope,
  faUserPlus,
} from "@fortawesome/free-solid-svg-icons";
import Input from "@/components/common/Input";
import Checkbox from "@/components/common/Checkbox";
import FormMessage from "@/components/common/FormMessage";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/common/Button";
import AuthBackButton from "../AuthBackButton";
import { ThemedLink } from "@/components/common/ThemedLink";
import handleSubmit from "@/lib/utils/submitWrapper";

const initialState = {
  username: "",
  email: "",
  password: "",
  passwordConfirm: "",
  agree: "",
  captcha: "",
  result: "",
};

export default function SignUpForm() {
  const [state, formAction, isPending] = useActionState(signUp, initialState);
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

  const searchParams = useSearchParams();

  const [username, setUsername] = useState(searchParams.get("username") ?? "");
  const [email, setEmail] = useState(searchParams.get("email") ?? "");

  useEffect(() => {
    if (hcaptchaRef.current) {
      hcaptchaRef.current.resetCaptcha();
    }
  }, [state]);

  return (
    <>
      <AuthBackButton href="/auth/" />
      <h1 className="text-3xl font-extrabold block mb-2">
        Set up a fresh account!
      </h1>
      <span className="text-base font-normal block mb-6">
        Welcome onboard! Get started by creating a new account.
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
          required
          name="username"
          placeholder="Username"
          id="usernameRegister"
          defaultValue={username}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setUsername(e.target.value)
          }
          message={state?.username}
          label="Username"
        />
        <Input
          icon={faEnvelope}
          type="text"
          required
          name="email"
          placeholder="E-mail"
          id="usernameRegister"
          defaultValue={email}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setEmail(e.target.value)
          }
          message={state?.email}
          label="E-mail"
        />
        <Input
          icon={faKey}
          type="password"
          required
          name="password"
          placeholder="Password"
          id="passwordRegister"
          message={state?.password}
          label="Password"
        />
        <Input
          icon={faKey}
          type="password"
          required
          name="passwordConfirm"
          placeholder="Confirm password"
          id="passwordConfirmRegister"
          message={state?.passwordConfirm}
          label="Confirm password"
        />
        <div className="my-4">
          <label className="block mb-2">
            Confirm you are human<span className="dark:text-sp-red-400 text-sp-red-400">*</span>
          </label>
          <HCaptcha
            sitekey={process.env.NEXT_PUBLIC_HCAPTCHA_SITEKEY ?? ""}
            ref={hcaptchaRef}
          />
          <FormMessage>{state.captcha}</FormMessage>
        </div>
        <Checkbox
          id="agree"
          name="agree"
          onChange={() => {}}
          className="mb-4"
          message={state.agree}
          required
        >
          I agree to{" "}
          <ThemedLink href="/docs/terms" withIcon isExternal>
            Terms and Conditions
          </ThemedLink>{" "}
          and{" "}
          <ThemedLink href="/docs/privacy" withIcon isExternal>
            Privacy Policy
          </ThemedLink>
        </Checkbox>
        <Checkbox
          id="newsletter"
          name="newsletter"
          onChange={() => {}}
          className="mb-4"
        >
          I would like to receive the newsletter and stay informed about the
          latest news.
        </Checkbox>
        <FormMessage>{state.result}</FormMessage>
        <div>
          <Button
            icon={faUserPlus}
            text={isPending ? "Loading..." : "Sign up"}
            submit
            variant="green"
            className="mt-6 w-full"
            disabled={isPending}
          />
        </div>
      </form>
    </>
  );
}
