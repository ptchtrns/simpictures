import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEnvelope,
  faAngleLeft,
} from "@fortawesome/free-solid-svg-icons";
import Link from "next/link"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "E-mail sent"
}

export default async function EmailSent(){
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
            E-mail sent!
          </h1>
          <span className="text-base font-normal block mb-12">
            Please check your inbox and follow the link provided for password reset.
          </span>
          <FontAwesomeIcon icon={faEnvelope} className="text-8xl block text-center w-full mb-12" />
        </>
    )
}