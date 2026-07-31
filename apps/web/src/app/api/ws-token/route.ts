import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/options';
import jwt from 'jsonwebtoken';

// Issue a short-lived JWT that the WS server can verify.
export async function GET() {
	const session = await getServerSession(authOptions as any);

	if (!session || !session.user || !session.user.id) {
		return new Response(JSON.stringify({ error: 'Not authenticated' }), {
			status: 401,
			headers: { 'Content-Type': 'application/json' },
		});
	}

	const secret = process.env.WS_JWT_SECRET || 'dev-ws-secret';

	const token = jwt.sign(
		{
			sub: session.user.id,
			email: session.user.email,
		},
		secret,
		{ expiresIn: '5m' }
	);

	return new Response(JSON.stringify({ token }), {
		status: 200,
		headers: { 'Content-Type': 'application/json' },
	});
}
