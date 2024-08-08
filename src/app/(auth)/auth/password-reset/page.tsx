import { checkAuth } from "@/app/actions/auth/checkAuth"
import ResetLinkForm from "./resetLinkForm"
import { redirect } from 'next/navigation'
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Password reset"
}

export default async function Page(){
  const user = await checkAuth()

  if(user){
      redirect('/member')
  }

    return(
      <>
        <ResetLinkForm />
      </>
    )
}