/**
 * This is the page for a member
 * 
 */

import type { Metadata } from 'next'

import { checkAuth } from '@/app/actions/auth/checkAuth'
import { redirect } from 'next/navigation'
import NoUser from './[username]/no-user'

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "No such user found"
  }
}

export default async function Home() {  
  const user: any = await checkAuth()
  if(user){ // if there is user and no username in url, redirect the user
    return redirect('/member/'+user.username)
  }else{
    return (
      <div className="">
        <NoUser />
      </div>
    )
  }
}