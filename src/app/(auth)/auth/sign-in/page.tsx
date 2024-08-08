import { checkAuth } from "@/app/actions/auth/checkAuth"
import SignInForm from "./signInForm"
import { redirect } from 'next/navigation'
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Sign in"
}

export default async function SignInPage(){
    const user = await checkAuth()

    if(user){
        redirect('/member')
    }

    return(
        <SignInForm />
    )
}