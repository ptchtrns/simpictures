import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faKey,
  faAngleLeft,
  faAngleRight,
  faEnvelope,
} from "@fortawesome/free-solid-svg-icons";
import Link from "next/link"
import { Metadata } from "next"
import AuthBackButton from "../../AuthBackButton";

export const metadata: Metadata = {
  title: "Password changed"
}

export default async function PasswordIsSet(){
    return(
        <>
          <AuthBackButton href="/auth/" />
          <h1 className="text-3xl font-extrabold block mb-2">
            New password is set!
          </h1>
          <span className="text-base font-normal block mb-12">
            You can now use your account
          </span>
          <FontAwesomeIcon icon={faKey} className="text-8xl block text-center w-full" />
          <div className="block relative mb-4 mt-12">
            <FontAwesomeIcon
              icon={faAngleRight}
              className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              color="white"
            />
            <Link href="/auth/sign-in" className="btn btn-blue w-full">
              Continue
            </Link>
          </div>
        </>
    )
}