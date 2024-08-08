import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEnvelope,
  faAngleRight,
} from "@fortawesome/free-solid-svg-icons";
import Link from "next/link"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Check your e-mail"
}

export default async function EmailSent(){
    return(
        <>
          <h1 className="text-4xl font-extrabold block mb-2">
            Welcome to SimPictures!
          </h1>
          <span className="text-base font-normal block mb-12">
            Please check your inbox and follow the link provided for verification.
          </span>
          <FontAwesomeIcon icon={faEnvelope} className="text-8xl block text-center w-full" />
          <div className="block relative mb-4 mt-12">
            <FontAwesomeIcon
              icon={faAngleRight}
              className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              color="white"
            />
            <Link href="/member" className="btn btn-blue w-full">
              Continue
            </Link>
          </div>
        </>
    )
}