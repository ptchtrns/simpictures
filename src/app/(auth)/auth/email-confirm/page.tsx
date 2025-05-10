import { z, ZodError } from "zod";
import { redirect } from "next/navigation";
import { Metadata } from "next";
import pgConnect from "@/lib/pgConnect";
import { ContactsApi, ContactsApiApiKeys, CreateContact } from "@getbrevo/brevo";

export const metadata: Metadata = {
  title: "E-mail confirm",
};

interface HomeProps {
  searchParams: Promise<{
    emailKey: string | null;
    email: string | null;
  }>;
}

export default async function Page({ searchParams }: HomeProps) {
  const client = await pgConnect();

  const email: string = (await searchParams).email ?? "";

  const emailKey: string = (await searchParams).emailKey ?? "";

  const Data = z.object({
    email: z
      .string()
      .min(2, { message: "Data outdated or incorrect" })
      .max(75, { message: "Data outdated or incorrect" })
      .email({ message: "Data outdated or incorrect" }),
    emailKey: z
      .string()
      .min(3, { message: "Data outdated or incorrect" })
      .max(100, { message: "Data outdated or incorrect" }),
  });

  let result;

  try {
    Data.parse({
      email: email,
      emailKey: emailKey,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      // Handle validation errors
      result = error.errors[0].message;
    } else {
      result = "An unexpected error occurred during validation.";
    }
  }

  try {
    const user = (
      await client.query(
        `SELECT id, newsletter FROM users WHERE email = $1 AND email_verify_key = $2`,
        [email, emailKey],
      )
    ).rows[0];
    if (!user) {
      result = "Data outdated or incorrect";
    } else {
      if(user.newsletter) {
        const apiInstance = new ContactsApi();
        apiInstance.setApiKey(
            ContactsApiApiKeys.apiKey,
            process.env.SECRET_BREVO_API_KEY ?? ''
        );
        
        const createContact = new CreateContact();

        createContact.email = user.email;
        createContact.listIds = [2];
        await apiInstance.createContact(createContact);
      }
      await client.query(
        `UPDATE users SET email_verify_key = null, status = 'normal', newsletter = null WHERE id = $1`,
        [user.id],
      );
    }
  } catch (error) {
    result =
      "Error checking and setting user when confirming email on sign up.";
    console.log(error);
  }

  if (result) {
    return (
      <>
        <div>
          <span>{result}</span>
        </div>
      </>
    );
  } else {
    redirect("/auth/email-confirm/success");
  }
}
