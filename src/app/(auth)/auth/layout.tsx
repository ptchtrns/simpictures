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
            <body className={`${mulish.variable} font-sans bg-bw6 dark:bg-bw0`}>
              <TopLoadingBar />
                <div>
                  <Suspense fallback={<Loading />}>
                    <main className="bg-white dark:bg-bw1 md:bg-bw6 dark:md:bg-bw0 h-screen w-full overflow-auto">
                        <div className="md:absolute md:top-1/2 md:left-1/2 md:transform md:-translate-x-1/2 md:-translate-y-1/2 bg-white dark:bg-bw1 md:rounded-xl md:border-bw5 dark:md:border-bw2 md:border md:w-[600px] mx-auto">
                            <div className="w-full p-12">
                                {children}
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
