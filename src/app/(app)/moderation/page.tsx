/**
 * This is the page for member data on member page
 */

import { getUser } from '@/app/actions/user/getUser'
import { redirect } from 'next/navigation'
import { checkAuth } from '@/app/actions/auth/checkAuth'

export default async function MemberData() {
  const user: any = await checkAuth()
  if(!user || user.status !== "moderator"){ // if no user and no username in url
    return redirect('/auth/')
  }

  return (
    <div className="block-element px-6 py-8">
      <h1>Welcome to the moderation panel!</h1>
    </div>
  )
}