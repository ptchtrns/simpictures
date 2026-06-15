import { z } from 'zod';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import {
  selectUserByEmailAndKey,
  updateUserEmailVerified,
} from '@/db/queries/users';
import { getConfig } from '@/lib/config';

export const metadata: Metadata = {
  title: 'E-mail confirm',
};

interface HomeProps {
  searchParams: Promise<{
    emailKey: string | null;
    email: string | null;
  }>;
}

export default async function Page({ searchParams }: HomeProps) {
  const [configError, config] = getConfig();
  const email: string = (await searchParams).email ?? '';

  const emailKey: string = (await searchParams).emailKey ?? '';

  const Data = z.object({
    email: z.email().min(2).max(75),
    emailKey: z.string().min(3).max(100),
  });

  let result;

  const validate = Data.safeParse({
    email: email,
    emailKey: emailKey,
  });
  if (!validate.success) {
    result = 'Data outdated or incorrect.';
  } else {
    result = 'An unexpected error occurred during validation.';
  }

  try {
    const user = await selectUserByEmailAndKey(email, emailKey);
    if (!user) {
      result = 'Data outdated or incorrect';
    } else {
      if (!configError && user.newsletter) {
        await fetch('https://api.brevo.com/v3/contacts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': config.SECRET_BREVO_API_KEY,
          },
          body: JSON.stringify({ email, listIds: [2] }),
        });
      }
      await updateUserEmailVerified(user.id);
    }
  } catch (error) {
    result =
      'Error checking and setting user when confirming email on sign up.';
    console.log(error);
  }

  if (result) {
    return <span>{result}</span>;
  } else {
    redirect('/auth/email-confirm/success');
  }
}
