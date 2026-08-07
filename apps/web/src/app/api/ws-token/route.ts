// apps/web/src/app/api/ws-token/route.ts
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/options';
import jwt from 'jsonwebtoken';
import { WS_JWT_SECRET } from '@repo/zod-validation/config';

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return Response.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const token = jwt.sign(
    { userId: session.user.id, email: session.user.email },
    WS_JWT_SECRET,
    { expiresIn: '45m' }
  );

  return Response.json({ token });
}

