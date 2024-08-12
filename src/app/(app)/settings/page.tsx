/**
 * This is the page for member data on member page
 */

import { getUser } from '@/app/actions/user/getUser'
import { redirect } from 'next/navigation'
import { checkAuth } from '@/app/actions/auth/checkAuth'

export default async function MemberData() {
  const user: any = await checkAuth()
  if(!user){ // if no user and no username in url
    return redirect('/auth/')
  }
  const res = await getUser(user.username, 'username')
  const userObject = res ? JSON.parse(res) : null
  if(!userObject){ // if there is not such user, redirect
    return redirect('/auth/')
  }

  return redirect('/settings/profile/')
}