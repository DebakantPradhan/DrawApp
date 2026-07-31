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

		const existingEmail = await UserModel.findOne({ email, isVerified: true });

		// Generate OTP
		const otp = Math.floor(100000 + Math.random() * 900000).toString();

		if (existingEmail) {
			if (existingEmail.isVerified) {
				return Response.json(
					{
						sucess: false,
						message:
							'Email already exists. Please log in or use a different email.',
					},
					{ status: 505 }
				);
			}else{
                const hashedPassword = await bcrypt.hash(password, 10);
                // Update OTP and expiry time for existing unverified user
                const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
                existingEmail.verifyCode = otp;
                existingEmail.verifyCodeExpiry = otpExpiry;
                existingEmail.password = hashedPassword;
                
                await existingEmail.save();
                // Proceed to send verification email below

            }

			return Response.json({ message: 'Email already taken, verify again' }, { status: 409 });
		} else {
			// Set OTP expiry time (e.g., 10 minutes from now)
			const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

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
					sucess: false,
					message:
						'Failed to send verification email. Here is the error: ' +
						verificationMail.message,
				},
				{ status: 500 }
			);
		}

		return Response.json(
			{
				sucess: true,
				message: 'User created successfully. Verification email sent.',
			},
			{ status: 201 }
		);
	} catch (error: any) {
		console.error('User registration error:', error);
		return Response.json(
			{ message: 'User registration failed', error: error.message },
			{ status: 500 }
		);
	}
}
