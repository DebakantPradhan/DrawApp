import NextAuth from 'next-auth';
import { authOptions } from './options';

// Create the NextAuth handler using the options defined in `options.ts`.
const handler = NextAuth(authOptions);

// The App Router expects exported functions for HTTP methods.
// Export the handler for GET and POST so NextAuth works for all auth routes.
export { handler as GET, handler as POST };
