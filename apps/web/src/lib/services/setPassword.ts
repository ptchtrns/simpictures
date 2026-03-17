import 'server-only';

import pgConnect from '../db/pgConnect';
import bcrypt from 'bcryptjs';
import { addEvent } from './securityEvents';
import { headers } from 'next/headers';
import { requestInfo } from './requestInfo';

export default async function setPassword(userId: number, password: string) {
  const headersList = await headers();
  const { ip, location } = requestInfo(headersList);

  const client = await pgConnect();

  const hashedPassword = await bcrypt.hash(password, 13);

  await client.query(
    `
    UPDATE users SET password = $1, password_change_key = null WHERE id = $2
  `,
    [hashedPassword, userId],
  );

  await addEvent({
    type: 'set_password',
    successful: true,
    userId: userId,
    ip: ip,
    location: location,
    resultCode: 'signed_up',
  });
}
