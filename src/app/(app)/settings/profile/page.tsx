/**
 * This is the page for general settings
 */

import { getUser } from '@/app/actions/user/getUser'
import { redirect } from 'next/navigation'
import { checkAuth } from '@/app/actions/auth/checkAuth'

import GeneralFormPage from './form'

export const maxDuration = 30

export default async function MemberData() {
  const user: any = await checkAuth()
  if(!user){ // if no user and no username in url
    return redirect('/auth/')
  }

  return (
    <>
      <h1 className="text-xl font-bold mb-2">Profile</h1>
      <GeneralFormPage userId={user.id} />
    </>
  )
}