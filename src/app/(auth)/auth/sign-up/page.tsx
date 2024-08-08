import { checkAuth } from "@/app/actions/auth/checkAuth"
import SignUpForm from "./signUpForm"
import { redirect } from 'next/navigation'
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Sign up"
}

export default async function SignInPage(){
    const user = await checkAuth()

    if(user){
        redirect('/member')
    }

    return(
        <SignUpForm />
    )
}