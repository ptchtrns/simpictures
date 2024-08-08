import Image from "next/image";
import Link from "next/link";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faRightToBracket,
  faUserPlus,
  faAngleLeft
} from "@fortawesome/free-solid-svg-icons";
import { checkAuth } from "../../actions/auth/checkAuth";
import { redirect } from "next/navigation";
import { StyledButtonLink } from "@/app/components/styledComponents/StyledButton";

export default async function AddForm() {
  const user = await checkAuth();

  if (user) {
    redirect("/member");
  }

  return (
    <>
        <div className="relative h-14 py-2 mb-6">
        <Link href="/">
          <FontAwesomeIcon
            icon={faAngleLeft}
            className="absolute m-auto top-0 bottom-0 text-2xl"
          />
        </Link>
      </div>
      
      <h1 className="text-4xl font-extrabold block mb-2">Welcome!</h1>
      <span className="text-base font-normal block mb-6">
        Please select an option to authorise yourself
      </span>
      <StyledButtonLink icon={faRightToBracket} href="/auth/sign-in/" text="Sign in" className="mb-4" />
      <StyledButtonLink icon={faUserPlus} href="/auth/sign-up/" text="Sign up" className="mb-4" />
    </>
  );
}
