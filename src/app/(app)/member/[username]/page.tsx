/**
 * This is the page for a member
 * 
 */

import type { Metadata } from 'next'

import { checkAuth } from '../../../actions/auth/checkAuth'
import { getUser } from '@/app/actions/user/getUser'
import MemberData from './member'
import { redirect } from 'next/navigation'
import NoUser from './no-user'
import ListPictures from '../../components/picture/listPictures'

interface HomeProps {
  params: { username: string }
}

export async function generateMetadata({params}: HomeProps): Promise<Metadata> {
  const username: string = params.username
  
  let userObject

  const user: any = await checkAuth()
  if(!user && !username){ // if no user and no username in url
    return {
      title: "No such user found"
    }
  }
  if(username){ // if there is a username however, get a user
    const result = await getUser(username, 'username')
    userObject = result ? JSON.parse(result) : null
  }
  if(!userObject){ // if there is not such user, redirect
    return {
      title: "No such user found"
    }
  }

  return {
    title: userObject.username,
    description: userObject.description
  }
}

export default async function Home({params}: HomeProps) {
  const username: string = params.username
  
  let userObject
  let sameUserMode: boolean;

  const user: any = await checkAuth()
  if(!user && !username){ // if no user and no username in url
    return (
      <div className="">
        <NoUser />
      </div>
    )
  }
  if(user && !username){ // if there is user and no username in url, redirect the user
    return redirect('/member/'+user.username)
  }
  const result = await getUser(username, 'username')
  userObject = result ? JSON.parse(result) : null
  if(!userObject){ // if there is not such user, redirect
    return (
      <div className="">
        <NoUser />
      </div>
    )
  }
  if(user && userObject.username === user.username){ // check if user is the same as the one signed in
    sameUserMode = true
  }else{
    sameUserMode = false
  }

  const filter = {user_id: userObject.id}

  return (
    <div className="">
      <MemberData user={JSON.stringify(userObject)} sameUserMode={sameUserMode} />
      <ListPictures filter={JSON.stringify(filter)} isPublished="all" />
    </div>
  )
}