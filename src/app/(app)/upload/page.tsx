import UploadForm from "./form"
import { checkAuth } from "@/app/actions/auth/checkAuth"
import { redirect } from 'next/navigation'

export const maxDuration = 60

const Public = async () => {
  const user: any = await checkAuth()
  if(!user){ // if no user
    return redirect('/auth/')
  }

  return (
    <>
      <UploadForm />
    </>
  )
}

export default Public