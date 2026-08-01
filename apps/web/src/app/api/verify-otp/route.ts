// apps/web/src/app/api/verify-otp/route.ts
import dbConnect from '@/lib/dbConnect';
import UserModel from '@/model/User.model';

export async function POST(request: Request) {
  await dbConnect();
  try {
    const { email, otp } = await request.json();

    const user = await UserModel.findOne({ email });
    if (!user) {
      return Response.json({ message: 'User not found' }, { status: 404 });
    }

    if (user.isVerified) {
      return Response.json({ message: 'Already verified' }, { status: 200 });
    }

    const isExpired = user.verifyCodeExpiry && user.verifyCodeExpiry < new Date();
    if (isExpired) {
      return Response.json({ message: 'OTP expired, please sign up again' }, { status: 410 });
    }

    if (user.verifyCode !== otp) {
      return Response.json({ message: 'Incorrect OTP' }, { status: 400 });
    }

    user.isVerified = true;
    user.verifyCode = undefined;
    user.verifyCodeExpiry = undefined;
    await user.save();

    return Response.json({ message: 'Email verified successfully' }, { status: 200 });
  } catch (error: any) {
    return Response.json({ message: 'Verification failed', error: error.message }, { status: 500 });
  }
}