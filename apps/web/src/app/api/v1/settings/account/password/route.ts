import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db/pool';
import setPassword from '@/services/auth/setPassword';
import handleValidationError from '@/lib/utils/handleValidationError';
import { getSessionUser } from '@/services/auth/getSessionUser';
import { ApiResponse } from '@/app/types/response';
import { changePasswordSchema } from '@/schemas/settings.schema';

const allowedFields = ['oldPassword', 'newPassword'] as const;

export async function POST(request: NextRequest) {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json(
      { message: 'Unauthorized.' } satisfies ApiResponse,
      { status: 401 },
    );
  }

  const { oldPassword, newPassword } = await request.json();

  try {
    const userPassword = (
      await pool.query(`SELECT password FROM users WHERE id = $1`, [user.id])
    ).rows[0]['password'];

    const passwordMatches = await bcrypt.compare(oldPassword, userPassword);

    if (!passwordMatches) {
      return NextResponse.json(
        {
          fieldErrors: { oldPassword: 'Incorrect password' },
        } satisfies ApiResponse,
        { status: 400 },
      );
    }
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { message: 'Error comparing passwords' } satisfies ApiResponse,
      { status: 500 },
    );
  }

  const validation = changePasswordSchema.safeParse({
    oldPassword,
    newPassword,
  });

  if (!validation.success) {
    const { root, fieldErrors } = handleValidationError(
      validation.error,
      allowedFields,
    );
    return NextResponse.json(
      { message: root, fieldErrors } satisfies ApiResponse,
      {
        status: 400,
      },
    );
  }

  try {
    await setPassword(user.id, newPassword);
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      {
        message:
          'An unexpected error occurred during setting your new password',
      } satisfies ApiResponse,
      { status: 500 },
    );
  }

  return NextResponse.json({
    message: 'Password has been successfully changed',
  } satisfies ApiResponse);
}
