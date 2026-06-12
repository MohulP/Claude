import { PrismaAdapter } from "@auth/prisma-adapter";
import type { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { authenticator } from "otplib";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/encryption";
import { env } from "@/env";

/**
 * NextAuth (Auth.js) configuration.
 *
 * Authentication is a two-factor process enforced via a single
 * CredentialsProvider:
 *   1. `email` + `password` are verified against the stored bcrypt hash.
 *   2. `totpCode` is verified against the user's encrypted TOTP secret.
 *
 * If MFA has not yet been enrolled for the account, sign-in is rejected —
 * MFA is mandatory, not optional, for this platform.
 */
export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 8, // 8 hours
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Email and password with MFA",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        totpCode: { label: "Authentication code", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password || !credentials?.totpCode) {
          throw new Error("Email, password, and authentication code are required.");
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase().trim() },
        });

        if (!user || !user.passwordHash) {
          // Avoid leaking which step failed.
          throw new Error("Invalid email, password, or authentication code.");
        }

        const passwordValid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!passwordValid) {
          throw new Error("Invalid email, password, or authentication code.");
        }

        if (
          !user.mfaEnabled ||
          !user.mfaSecretCiphertext ||
          !user.mfaSecretIv ||
          !user.mfaSecretAuthTag
        ) {
          throw new Error("Multi-factor authentication is required but not configured for this account.");
        }

        const totpSecret = decryptSecret({
          ciphertext: user.mfaSecretCiphertext,
          iv: user.mfaSecretIv,
          authTag: user.mfaSecretAuthTag,
        });

        const totpValid = authenticator.check(credentials.totpCode, totpSecret);
        if (!totpValid) {
          throw new Error("Invalid email, password, or authentication code.");
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) {
        session.user.id = token.userId as string;
      }
      return session;
    },
  },
  secret: env.NEXTAUTH_SECRET,
};
