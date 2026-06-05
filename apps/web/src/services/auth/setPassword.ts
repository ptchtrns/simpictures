import 'server-only';

import pool from '@/lib/db/pool';
import bcrypt from 'bcryptjs';
import { addEvent } from '../securityEvents.service';
import { headers } from 'next/headers';
import { requestInfo } from '../../lib/utils/requestInfo';

export default async function setPassword(userId: number, password: string) {
  const headersList = await headers();
  const { ip, location } = requestInfo(headersList);

  const hashedPassword = await bcrypt.hash(password, 13);

  await pool.query(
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
