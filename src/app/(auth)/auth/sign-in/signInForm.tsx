'use client'
 
import { useState, useEffect, useRef } from 'react'
import { useFormState, useFormStatus } from 'react-dom'
import { signIn } from '@/app/actions/auth/signIn'
import Link from 'next/link'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faAngleLeft, faUser, faKey, faRightToBracket } from '@fortawesome/free-solid-svg-icons'
import StyledInput from "@/app/components/styledComponents/StyledInput";
import { StyledLink } from '@/app/components/styledComponents/StyledLink'
import HCaptcha from '@hcaptcha/react-hcaptcha'
import FormMessage from '@/app/components/FormMessage'

const initialState = {
  message: '',
  captcha: '',
  username: '',
  password: ''
}

function SubmitButton() {
    const { pending } = useFormStatus()
   
    return (
      <div className="block relative mb-4">
          <FontAwesomeIcon icon={faRightToBracket} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" color="white" />
          <button className="btn btn-blue w-full" type="submit" aria-disabled={pending}>
          {pending ? "Loading..." : "Sign in"}
          </button>
      </div>
    )
  }
 
export default function SignInForm() {
    const [state, formAction] = useFormState(signIn, initialState)
    const hcaptchaRef = useRef<HCaptcha>(null);
    const [platformValue, setPlatformValue] = useState("")
    
    useEffect(() => {
      if ((window.navigator as any).userAgentData) {
        const browser = (window.navigator as any).userAgentData.brands?.[0]?.brand ?? "Unknown browser";
        const platform = (window.navigator as any).userAgentData.platform ?? "unknown platform";
        setPlatformValue(browser + ", " + platform);
      } else {
        // Set a default value for platformInput if necessary
        setPlatformValue("Unknown");
      }
    }, [])

    useEffect(() => {
      if (hcaptchaRef.current) {
        hcaptchaRef.current.resetCaptcha();
      }
    }, [state])
  
  
    return (
      <>
          <div className="relative h-14 py-2 mb-6">
            <Link href="/auth/">
              <FontAwesomeIcon icon={faAngleLeft} className="absolute m-auto top-0 bottom-0 text-2xl" />
            </Link>
          </div>
          <h1 className="text-4xl font-extrabold block mb-2">Already a member?</h1>
          <span className="text-base font-normal block mb-6">Sign in to access all of the features. We&apos;re thrilled to have you back!</span>
          <form action={formAction}> 
            <input type="hidden" id="platform" name="platform" defaultValue={platformValue} required />
            <label htmlFor="usernameLogin">
                Username/e-mail
            </label>
            <StyledInput icon={faUser} type="text" placeholder="Username" id="usernameLogin" name="username" required={true} maxLength={100} message={state?.username} />
            <label htmlFor="passwordLogin">
                Password
            </label>
            <StyledInput icon={faKey} type="password" placeholder="Password" id="passwordLogin" name="password" required={true} maxLength={100} message={state?.password} />
            <div>
            { state.captcha && (
              <>
                <div className="mb-4">
                  <HCaptcha
                    sitekey={process.env.NEXT_PUBLIC_HCAPTCHA_SITEKEY ?? ""}
                    ref={hcaptchaRef}
                  />
                  <FormMessage>{state.captcha}</FormMessage>
                </div>
              </>
            )}
            <SubmitButton />
            </div>
            <div><StyledLink href="/auth/password-reset" withIcon isExternal>Forgot your password?</StyledLink></div>
          </form>
      </>
    )
}