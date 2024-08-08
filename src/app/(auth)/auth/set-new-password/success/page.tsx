import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faKey,
  faAngleLeft,
  faAngleRight,
  faEnvelope,
} from "@fortawesome/free-solid-svg-icons";
import Link from "next/link"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Password changed"
}

export default async function PasswordIsSet(){
    return(
        <>
          <div className="relative h-14 py-2 mb-6">
            <Link href="/auth/">
              <FontAwesomeIcon
                icon={faAngleLeft}
                className="absolute m-auto top-0 bottom-0 text-2xl"
              />
            </Link>
          </div>
          <h1 className="text-4xl font-extrabold block mb-2">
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