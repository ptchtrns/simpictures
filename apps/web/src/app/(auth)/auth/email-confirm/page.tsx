import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { confirmEmail } from '@/services/auth/emailConfirm.service';
import { emailConfirmSchema } from '@/schemas/auth.schema';

export const metadata: Metadata = {
  title: 'E-mail confirm',
};

interface HomeProps {
  searchParams: Promise<{
    emailKey: string;
    email: string;
  }>;
}

const Page = async ({ searchParams }: HomeProps) => {
  const { email, emailKey } = await searchParams;

  const validation = emailConfirmSchema.safeParse({ email, emailKey });
  if (!validation.success) {
    return <span>Data outdated or incorrect.</span>;
  }

  const [error] = await confirmEmail(email, emailKey);
  if (error) {
    return <span>Data outdated or incorrect.</span>;
  }

  redirect('/auth/email-confirm/success');
};

export default Page;
