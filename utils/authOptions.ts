import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import AdminUser from "@/models/user";
import dbConnect from "@/utils/dbConnect";
import bcrypt from "bcrypt";
import config from "@/config";

export const authOptions: NextAuthOptions = {
    session: {
        strategy: "jwt",
    },
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            authorize: async (credentials) => {
                await dbConnect();
                const { email, password } = credentials as { email: string; password: string };
                const user = await AdminUser.findOne({ email }).lean();
                if (!user) {
                    throw new Error("Invalid credentials");
                }
                const isPasswordCorrect = await bcrypt.compare(password, user.password);
                if (!isPasswordCorrect) {
                    throw new Error("Invalid credentials");
                }
                const u = user as { _id: { toString(): string }; email: string; name: string; role: string; image?: string };
                return { id: u._id.toString(), email: u.email, name: u.name, role: u.role, image: u.image ?? "" };
            },
        }),
    ],
    secret: config.NEXTAUTH_SECRET,
    pages: {
        signIn: "/admin/login",
    },
    callbacks: {
        async session({ session, token }) {
            session.user = token.user as { id: string; email: string; name: string; role: string; image: string;};
            return session;
        },
        async jwt({ token, user }) {
            if (user) {
                const u = user as { id: string; email: string; name: string; role: string; image: string };
                token.user = { id: u.id, email: u.email, name: u.name, role: u.role, image: u.image };
                token.email = u.email;
                return token;
            }
            const email = token.email ?? (token.user as { email?: string })?.email;
            if (email) {
                await dbConnect();
                const u = await AdminUser.findOne({ email }).select("-password").lean();
                if (u) {
                    const { _id, ...rest } = u as { _id: { toString(): string }; [k: string]: unknown };
                    token.user = { id: _id.toString(), ...rest };
                }
            }
            return token;
        },
    },
};