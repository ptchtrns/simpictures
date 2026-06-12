import 'server-only';

import bcrypt from 'bcryptjs';
import { headers } from 'next/headers';
import { addEvent } from '../securityEvents.service';
import { requestInfo } from '../../lib/utils/requestInfo';
import { updateUserPassword } from '@/db/queries/users';

export default async function setPassword(userId: number, password: string) {
  const headersList = await headers();
  const { ip, location } = requestInfo(headersList);

  const hashedPassword = await bcrypt.hash(password, 13);

  await updateUserPassword(userId, hashedPassword);

  await addEvent({
    type: 'set_password',
    successful: true,
    userId: userId,
    ip: ip,
    location: location,
    resultCode: 'signed_up',
  });
}
