import { internal_checkAuth } from '@/lib/internalCheckAuth';

import axios from 'axios';
import { NextResponse } from 'next/server';

export async function GET() {
    try {
        const user = await internal_checkAuth();
        if(!user)
            return NextResponse.json(
                { error: "Error checking newsletter subscription" },
                { status: 401 },
            );
        if (user.status === "banned" || user.status === "unverified")
            return NextResponse.json(
                { error: "Error checking newsletter subscription" },
                { status: 401 },
            );
        const response = await axios.get(
            `https://api.brevo.com/v3/contacts/${user.email}`,
            {
                headers: {
                    'api-key': process.env.SECRET_BREVO_API_KEY ?? ''
                }
            }
        )
        const result = {
            blacklisted: response.data.emailBlacklisted
        }
        return NextResponse.json(result);
    } catch (error) {
        if (axios.isAxiosError(error)) {
            if (error.response?.status === 404) {
                return NextResponse.json(
                    { error: "No contact found" },
                    { status: 404 }
                );
            }
        }

        console.error("Error fetching newsletter subscription:", error);
        return NextResponse.json(
            { error: "Error fetching newsletter subscription" },
            { status: 500 },
        );
  }
}

export async function DELETE() {
    try {
        const user = await internal_checkAuth();
        if(!user)
            return NextResponse.json(
                { error: "Error removing newsletter subscription" },
                { status: 401 },
            );
        if (user.status === "banned" || user.status === "unverified")
            return NextResponse.json(
                { error: "Error removing newsletter subscription" },
                { status: 401 },
            );
        await axios.delete(
            `https://api.brevo.com/v3/contacts/${user.email}`,
            {
                headers: {
                    'api-key': process.env.SECRET_BREVO_API_KEY ?? ''
                }
            }
        )
        return new NextResponse(null, {
            status: 204,
          })
    } catch (error) {
        console.error("Error unsubscribing from the newsletter:", error);
        return NextResponse.json(
            { error: "Error unsubscribing from the newsletter" },
            { status: 500 },
        );
  }
}


export async function POST() {
    try {
        const user = await internal_checkAuth();
        if(!user)
            return NextResponse.json(
                { error: "Error checking newsletter subscription" },
                { status: 401 },
            );
        if (user.status === "banned" || user.status === "unverified")
            return NextResponse.json(
                { error: "Error checking newsletter subscription" },
                { status: 401 },
            );
        await axios.post(
            `https://api.brevo.com/v3/contacts`,
            {
                email: user.email,
                listIds: [2]
            },
            {
                headers: {
                    'api-key': process.env.SECRET_BREVO_API_KEY ?? ''
                }
            }
        )
        return new NextResponse(null, {
            status: 204,
        })
    } catch (error) {
        console.error("Error unsubscribing from the newsletter:", error);
        return NextResponse.json(
            { error: "Error unsubscribing from the newsletter" },
            { status: 500 },
        );
  }
}