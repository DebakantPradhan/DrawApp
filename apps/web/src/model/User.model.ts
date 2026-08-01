import mongoose, { Schema, Document } from 'mongoose';

// export interface Message extends Document {
// 	content: string;
// 	createdAt: Date;
// }

// const MessageSchema: Schema<Message> = new mongoose.Schema({
// 	content: {
// 		type: String,
// 		required: true,
// 	},
// 	createdAt: {
// 		type: Date,
// 		required: true,
// 		default: Date.now,
// 	},
// });

export interface User extends Document {
	username: string;
	email: string;
	password?: string;
	verifyCode?: string;
	verifyCodeExpiry?: Date;
	isVerified: boolean;
	provider: string; // "credentials" | "google" | "github"
}

// Updated User schema
const UserSchema: Schema<User> = new mongoose.Schema({
	username: { type: String, required: true, trim: true, unique: true },
	email: { type: String, required: true, unique: true, match: [/.+\@.+\..+/, 'Invalid email'] },
	password: { type: String, required: false },
	verifyCode: { type: String, required: false },
	verifyCodeExpiry: { type: Date, required: false },
	isVerified: { type: Boolean, default: false },
	provider: { type: String, enum: ['credentials', 'google', 'github'], default: 'credentials' },
});

const UserModel =
	(mongoose.models.User as mongoose.Model<User>) || mongoose.model<User>('User', UserSchema);

export default UserModel;
