import { internal_checkAuth } from '@/lib/internalCheckAuth';

import { ContactsApi, ContactsApiApiKeys, CreateContact } from '@getbrevo/brevo';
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
        const apiInstance = new ContactsApi();
        apiInstance.setApiKey(
            ContactsApiApiKeys.apiKey,
            process.env.SECRET_BREVO_API_KEY ?? ''
        );
        const response = await apiInstance.getContactInfo(user.email).catch(() => null);
        if(!response) return NextResponse.json({ error: "No contact found" }, { status: 404 });
        const result = {
            blacklisted: response.body.emailBlacklisted
        }
        return NextResponse.json(result);
    } catch (error) {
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
                { error: "Error checking newsletter subscription" },
                { status: 401 },
            );
        if (user.status === "banned" || user.status === "unverified")
            return NextResponse.json(
                { error: "Error checking newsletter subscription" },
                { status: 401 },
            );
        const apiInstance = new ContactsApi();
        apiInstance.setApiKey(
            ContactsApiApiKeys.apiKey,
            process.env.SECRET_BREVO_API_KEY ?? ''
        );
        await apiInstance.deleteContact(user.email);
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
        const apiInstance = new ContactsApi();
        apiInstance.setApiKey(
            ContactsApiApiKeys.apiKey,
            process.env.SECRET_BREVO_API_KEY ?? ''
        );
        
        const createContact = new CreateContact();

        createContact.email = user.email;
        createContact.listIds = [2];
        await apiInstance.createContact(createContact);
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