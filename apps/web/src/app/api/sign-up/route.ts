import dbConnect from '@/lib/dbConnect';
import UserModel from '@/model/User.model';

import { sendVerificationEmail } from '@/lib/sendVerificationMail';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
	const db = await dbConnect();

	try {
		const { username, email, password } = await request.json();

		const existingUserName = await UserModel.findOne({
			username,
			isVerified: true,
		});

		if (existingUserName) {
			return Response.json({ message: 'Username already taken' }, { status: 409 });
		}

		const existingEmail = await UserModel.findOne({ email });

		// Generate OTP
		const otp = Math.floor(100000 + Math.random() * 900000).toString();

		if (existingEmail) {
			if (existingEmail.isVerified) {
				return Response.json(
					{
						success: false,
						message: 'Email already exists. Please log in or use a different email.',
					},
					{ status: 409 }
				);
			}

			// Existing but not verified: update OTP, expiry and (new) password then fall through
			const hashedPassword = await bcrypt.hash(password, 10);
			const otpExpiry = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes from now
			existingEmail.verifyCode = otp;
			existingEmail.verifyCodeExpiry = otpExpiry;
			existingEmail.password = hashedPassword;

			await existingEmail.save();
			// fall through to send verification email below
		} else {
			// Set OTP expiry time (e.g., 30 minutes from now)
			const otpExpiry = new Date(Date.now() + 30 * 60 * 1000);

			// Hash password
			const hashedPassword = await bcrypt.hash(password, 10);
			// Create new user with OTP and expiry
			const newUser = new UserModel({
				username,
				email,
				password: hashedPassword,
				verifyCode: otp,
				verifyCodeExpiry: otpExpiry,
				isVerified: false,
			});

			await newUser.save();
		}

		// send otp
		const verificationMail = await sendVerificationEmail({ email, otp });

		if (!verificationMail.success) {
			return Response.json(
				{
					success: false,
					message:
						'Failed to send verification email. Here is the error: ' +
						verificationMail.message,
				},
				{ status: 500 }
			);
		}

		return Response.json(
			{
				success: true,
				message: 'User created successfully. Verification email sent.',
			},
			{ status: 201 }
		);
	} catch (error: any) {
		console.error('User registration error:', error);
		return Response.json(
			{
				success: false,
				message: `User registration failed because ${error?.message ?? 'unknown error'}`,
				error: error?.message ?? String(error),
			},
			{ status: 500 }
		);
	}
}
