/**
 * This is the page for member data on member page
 */

import { getUser } from '@/app/actions/user/getUser'
import { redirect } from 'next/navigation'
import { checkAuth } from '@/app/actions/auth/checkAuth'
import ListPictures from '../../components/picture/listPictures'

export default async function MemberData() {
  const user: any = await checkAuth()
  if(!user || user.status !== "moderator"){ // if no user and no username in url
    return redirect('/auth/')
  }

  return (
    <div className="py-8">
      <ListPictures filter={JSON.stringify({})} isPublished="unpublishedWithoutRejected" submissionMode={true} inverted />
    </div>
  )
}