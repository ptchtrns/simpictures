"use client";

import { Button } from "@/components/common/Button";
import Input from "@/components/common/Input";
import {
  faRightToBracket,
  faUser,
  faUserPlus,
} from "@fortawesome/free-solid-svg-icons";
import { ChangeEvent, useState } from "react";
import { z } from "zod";
import AuthBackButton from "./AuthBackButton";

const emailSchema = z.string().email();

export default function InitialForm() {
  const [userInput, setUserInput] = useState("");

  const isEmail = emailSchema.safeParse(userInput).success;

  const signUpHref = isEmail
    ? `/auth/sign-up/?email=${encodeURIComponent(userInput)}`
    : `/auth/sign-up/?username=${encodeURIComponent(userInput)}`;

  return (
    <>
      <AuthBackButton href="/" />
      <h1 className="text-3xl font-extrabold block mb-2">Welcome!</h1>
      <span className="text-base font-normal block mb-6">
        Please select an option to authorise yourself
      </span>
      <Input
        icon={faUser}
        type="text"
        placeholder="Username"
        id="usernameLogin"
        name="username"
        defaultValue={userInput}
        onChange={(e: ChangeEvent<HTMLInputElement>) =>
          setUserInput(e.target.value)
        }
        required={true}
        maxLength={100}
        label="Username or e-mail"
      />
      <div className="mt-8">
        <Button
          icon={faRightToBracket}
          href={`/auth/sign-in/?user=${encodeURIComponent(userInput)}`}
          text="Log in"
          className="mb-4 w-full"
          variant="blue"
        />
        <Button
          icon={faUserPlus}
          href={signUpHref}
          text="Sign up"
          className="mb-2 w-full"
          variant="green"
        />
      </div>
    </>
  );
}
