import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

interface VerificationEmailProps {
	username: string;
	otp: string;
}

export default async function sendVerificationEmail({ username, otp }: VerificationEmailProps) {
	try {
		const { data, error } = await resend.emails.send({
			from: 'Acme <onboarding@resend.dev>',
			to: username,
			subject: 'OTP Verification Code',
			html: `<strong>Your OTP code is: ${otp}</strong>`,
		});

		if (error) {
			throw new Error(`Failed to send email: ${error.message}`);
		}

		console.log({ data });
	} catch (error) {
		console.error('Error sending verification email:', error);
	}
}

// (async function () {
// 	const { data, error } = await resend.emails.send({
// 		from: 'Acme <onboarding@resend.dev>',
// 		to: ['delivered@resend.dev'],
// 		subject: 'Hello World',
// 		html: '<strong>It works!</strong>',
// 	});

// 	if (error) {
// 		return console.error({ error });
// 	}

// 	console.log({ data });
// })();
