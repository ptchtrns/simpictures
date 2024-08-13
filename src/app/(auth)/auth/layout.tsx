import { Suspense } from 'react'
import Loading from './loading'
import Link from 'next/link'

import type { Metadata } from 'next'
import '../../globals.css'
import { headers } from 'next/headers'
import React from 'react'

import "@fortawesome/fontawesome-svg-core/styles.css"
import { config } from "@fortawesome/fontawesome-svg-core"; 
config.autoAddCss = false;

import { Mulish } from 'next/font/google'
import CookieMessage from '@/app/components/CookieMessage'
import TopLoadingBar from '@/app/components/TopLoadingBar'

const mulish = Mulish({
  variable: '--font-mulish',
  subsets: ['latin'],
  weight: 'variable',
})

export const metadata: Metadata = {
  title: {
    template: "%s - SimPictures",
    default: "Authorize - SimPictures"
  },
  description: 'A revolutionary website catering specifically to flight simmers.',
}
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
    return (
        <html lang="en">
            <body className={`${mulish.variable} font-sans bg-bw6 dark:bg-bw1`}>
              <TopLoadingBar />
                <div>
                  <Suspense fallback={<Loading />}>
                    <main className="bg-white dark:bg-bw1 md:bg-bw6 dark:md:bg-bw1 min-h-screen w-full overflow-auto">
                        <div className="bg-white dark:bg-bw1 md:my-12 md:rounded-2xl md:border-bw5 dark:md:border-bw2 md:border-2 md:w-3/5 lg:w-2/5 mx-auto">
                            <div className="w-4/5 mx-auto my-12">
                                {children}
                                <Link href="test">Privacy policy</Link> &#x2022; <Link href="test">Terms of Service</Link> &#x2022; <Link href="https://simpictures.atlassian.net/servicedesk/customer/portal/1">Support</Link>
                            </div>
                        </div>
                    </main>
                  </Suspense>
                </div>
                <CookieMessage />
            </body>
        </html>
    )
}
