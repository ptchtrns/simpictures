import { checkAuth } from "@/app/actions/auth/checkAuth"
import { redirect } from 'next/navigation'
import NewPasswordForm from "./resetPasswordForm"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Set new password"
}

interface HomeProps {
  searchParams: {
    resetKey: string | null;
    email: string | null;
  };
}

export default async function Page({searchParams}: HomeProps){
  const user = await checkAuth()

  if(user){
      redirect('/member')
  }

  const resetKey: string = searchParams.resetKey ?? ""

  const email: string = searchParams.email ?? ""

  if(resetKey === "" || email === ""){
    redirect('/auth')
  }

  return(
    <>
      <NewPasswordForm email={email} resetKey={resetKey} />
    </>
  )
}