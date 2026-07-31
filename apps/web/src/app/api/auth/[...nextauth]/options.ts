import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GitHubProvider from 'next-auth/providers/github';
import GoogleProvider from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/dbConnect';
import UserModel from '@/model/User.model';

export const authOptions: NextAuthOptions = {
	// Configure one or more authentication providers
	providers: [
		GitHubProvider({
			clientId: process.env.GITHUB_ID as string,
			clientSecret: process.env.GITHUB_SECRET as string,
		}),
		GoogleProvider({
			clientId: process.env.GOOGLE_CLIENT_ID as string,
			clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
		}),

		CredentialsProvider({
			// The name to display on the sign in form (e.g. "Sign in with...")
			name: 'Credentials',
			// `credentials` is used to generate a form on the sign in page.
			// You can specify which fields should be submitted, by adding keys to the `credentials` object.
			// e.g. domain, username, password, 2FA token, etc.
			// You can pass any HTML attribute to the <input> tag through the object.
			credentials: {
				username: { label: 'Email/username', type: 'text' },
				password: { label: 'Password', type: 'password' },
			},
			async authorize(credentials, req) {
				const db = await dbConnect();

				try {
					const user = await UserModel.findOne({
						$or: [
							{ email: credentials?.username },
							{ username: credentials?.username },
						],
					});

					if (!user) {
						throw new Error('No user found with the email or username');
					}

					if (!user.isVerified) {
						throw new Error('User verification not completed');
					}

					const isPasswordCorrect = await bcrypt.compare(
						credentials?.password as string,
						user.password
					);

					// If password comparison returns false, the provided password is incorrect.
					if (!isPasswordCorrect) {
						throw new Error('Incorrect Password');
					}

					// return user

					return {
						id: String(user._id),
						email: user.email,
						username: user.username,
						isVerified: user.isVerified,
					};
				} catch (err: any) {
					throw new Error(err);
				}
			},
		}),
	],
	// pages: {
	// 	signIn: '/signin',
	// 	signOut: '/auth/signout',
	// },
	callbacks: {
		async jwt({ token, user }) {
			if (user) {
				token.id = user.id;
			}
			return token;
		},
		async session({ session, token }) {
			if (session.user && token) {
				session.user.id = token.id as string;
			}
			return session;
		},
	},
	session: {
		strategy: 'jwt',
	},
};
