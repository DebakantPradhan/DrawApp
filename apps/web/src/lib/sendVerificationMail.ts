import { ApiResponse } from '../types/ApiResponse';
import resend from './resend';
interface VerificationEmailProps {
    email: string;
	otp: string;
}

export async function sendVerificationEmail({ email, otp }: VerificationEmailProps): Promise<ApiResponse<void>> {
	try {
		const { data, error } = await resend.emails.send({
			from: 'DevKrafts <onboarding@devkraft.studio>',
			to: email,
			subject: 'OTP Verification Code',
			html: `<strong>Your OTP code is: ${otp}</strong>`,
		});

		if (error) {
			throw new Error(`Failed to send email: ${error.message}`);
		}

		console.log({ data });

        return {
            success: true,
            message: 'Verification email sent successfully',
        };
	} catch (error: any) {
		console.error('Error sending verification email:', error);
		return {
			success: false,
			message: 'Failed to send verification email',
			error: error.message,
		};
	}
}