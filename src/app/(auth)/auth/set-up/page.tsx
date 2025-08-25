import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAngleRight, faSliders } from "@fortawesome/free-solid-svg-icons";
import Link from "next/link";
import { Metadata } from "next";
import NotificationsForm from "@/app/(app)/settings/notifications/NotificationsForm";
import { redirect } from "next/navigation";
import { internal_checkAuth } from "@/lib/internalCheckAuth";
import { StyledLink } from "@/app/components/styledComponents/StyledLink";

export const metadata: Metadata = {
  title: "Set up your account",
};

export default async function SetUp() {
  const user = await internal_checkAuth();

  if (!user) {
    redirect("/auth");
  }
  return (
    <>
      <h1 className="text-3xl font-extrabold block mb-2">
        Welcome to SimPictures!
      </h1>
      <span className="text-base font-normal block mb-4">
        Let&apos;s set up a few things so you are ready to go.
      </span>
      <FontAwesomeIcon
        icon={faSliders}
        className="text-8xl block text-center w-full my-12"
      />
      <h2 className="mb-2">Notification options</h2>
      <p className="mb-4">
        Here you can set up notifications you&apos;d like to receive - you can
        always change these settings later.
      </p>
      <div className="block-element with-border with-rounded p-4">
        <NotificationsForm />
      </div>
      <h2 className="mb-2 mt-4">Before you upload...</h2>
      <p className="mb-4">
        We manually check every screenshot you upload. If you want to have the
        best chance for your submissions getting accepted, as well as to learn
        the best practices in virtual aviation photography,{" "}
        <b>
          I highly recommend to read{" "}
          <StyledLink href="/blog/perfect-screenshots" isExternal withIcon>
            this article
          </StyledLink>
        </b>
        , which will help you understand SimPictures standards.
      </p>
      <h2 className="mb-2">Join our Discord community!</h2>
      <p className="mb-8">
        Hang out with the community in our{" "}
        <b>
          <StyledLink href="https://discord.gg/s2AkCsBPj3" isExternal withIcon>
            Discord server
          </StyledLink>
        </b>
        !
      </p>
      <div className="block relative mb-4">
        <FontAwesomeIcon
          icon={faAngleRight}
          className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          color="white"
        />
        <Link href="/auth/email-sent" className="btn btn-blue w-full">
          Continue
        </Link>
      </div>
    </>
  );
}
