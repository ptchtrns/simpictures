import SignUpForm from "./signUpForm"
import { redirect } from 'next/navigation'
import { Metadata } from "next"
import { internal_checkAuth } from "@/lib/internalCheckAuth"

export const metadata: Metadata = {
  title: "Sign up"
}

export default async function SignInPage(){
    const user = await internal_checkAuth()

    if(user){
        redirect('/member')
    }

    return(
        <SignUpForm />
    )
}