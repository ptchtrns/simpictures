import type { Metadata } from 'next'
import '../globals.css'
import { headers } from 'next/headers'
import React, { Suspense, useState } from 'react'
import AppHeader from './components/appHeader'

import "@fortawesome/fontawesome-svg-core/styles.css"
import { config } from "@fortawesome/fontawesome-svg-core"; 
config.autoAddCss = false;

import { Mulish } from 'next/font/google'
import CookieMessage from '@/app/components/CookieMessage'
import TopLoadingBar from '../components/TopLoadingBar'
import ToastWrapper from './components/ToastWrapper'

const mulish = Mulish({
  variable: '--font-mulish',
  subsets: ['latin'],
  weight: 'variable',
})

export const metadata: Metadata = {
  title: {
    template: "%s - SimPictures",
    default: "SimPictures"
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
            <body className={`${mulish.variable} font-sans bg-bw6 dark:bg-bw0 relative`}>
              <TopLoadingBar />
              <div>
                <Suspense>
                  <AppHeader />
                </Suspense>
                <div className="pt-[5rem] pb-12 overflow-auto mx-1.5 sm:mx-12 md:mx-28 xl:mx-48 2xl:mx-56 !min-h-[calc(100vh)]"> {/* Padding top is calculated from two tailwind sizes, 20 and 6. So pt-6.5rem = pt-20 + pt-6 */}
                  <div className="max-w-[1300px] mx-auto">
                    <ToastWrapper>
                      {children}
                      <CookieMessage />
                    </ToastWrapper>
                  </div>
                </div>
              </div>
            </body>
        </html>
    )
}
