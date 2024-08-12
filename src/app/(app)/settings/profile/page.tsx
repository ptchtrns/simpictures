/**
 * This is the page for general settings
 */

import { getUser } from '@/app/actions/user/getUser'
import { redirect } from 'next/navigation'
import { checkAuth } from '@/app/actions/auth/checkAuth'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faPlus, faEllipsis, faLink, faPen } from '@fortawesome/free-solid-svg-icons'
import GeneralForm from './form'

export const maxDuration = 60

export const fetchCache = 'force-no-store'; // do not cache this page

export default async function MemberData() {
  const user: any = await checkAuth()
  if(!user){ // if no user and no username in url
    return redirect('/auth/')
  }
  const userObject = await getUser(user.username, 'username')
  if(!userObject){ // if there is not such user, redirect
    return redirect('/auth/')
  }

  return (
    <>
      <h1 className="text-xl font-bold">Profile</h1>
      <GeneralForm user={userObject} />
    </>
  )
}