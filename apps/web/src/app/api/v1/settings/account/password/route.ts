import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db/pool';
import setPassword from '@/lib/services/setPassword';
import handleValidationError from '@/lib/utils/handleValidationError';
import { getSessionUser } from '@/lib/services/auth/getSessionUser';
import {
  createErrorResponse,
  createResponse,
} from '@/lib/utils/createResponse';

const allowedFields = ['oldPassword', 'newPassword'] as const;

export async function POST(request: NextRequest) {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json(createErrorResponse('Unauthorized.'), {
      status: 401,
    });
  }

  const { oldPassword, newPassword } = await request.json();

  try {
    const userPassword = (
      await pool.query(`SELECT password FROM users WHERE id = $1`, [user.id])
    ).rows[0]['password'];

    const passwordMatches = await bcrypt.compare(oldPassword, userPassword);

    if (!passwordMatches) {
      return NextResponse.json(
        createErrorResponse(undefined, { oldPassword: 'Incorrect password' }),
        { status: 400 },
      );
    }
  } catch (error) {
    console.log(error);
    return NextResponse.json(createErrorResponse('Error comparing passwords'), {
      status: 500,
    });
  }

  const Data = z.object({
    oldPassword: z
      .string()
      .max(100, { message: 'Password must be 100 or less characters long' }),
    newPassword: z
      .string()
      .min(8, { message: 'Password should be at least 8 characters long' })
      .max(100, { message: 'Password must be 100 or less characters long' }),
  });

  const result = Data.safeParse({ oldPassword, newPassword });

  if (!result.success) {
    const { root, fieldErrors } = handleValidationError(
      result.error,
      allowedFields,
    );
    return NextResponse.json(createErrorResponse(root, fieldErrors), {
      status: 400,
    });
  }

  try {
    await setPassword(user.id, newPassword);
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      createErrorResponse(
        'An unexpected error occurred during setting your new password',
      ),
      { status: 500 },
    );
  }

  return NextResponse.json(
    createResponse(undefined, 'Password has been successfully changed'),
  );
}
