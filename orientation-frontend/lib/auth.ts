import { getServerSession } from "next-auth"
import { NextAuthOptions } from "next-auth"
import GoogleProvider from "next-auth/providers/google"
import { API_BASE_URL } from "@/lib/api/config"

declare module "next-auth" {
  interface Session {
    backendAccessToken?: string
    backendUserRole?: string
  }
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        console.warn("[NextAuth jwt] New account, syncing with backend...")
        try {
          const res = await fetch(`${API_BASE_URL}/auth/google`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: token.email,
              name: token.name,
            }),
          })
          const data = await res.json()
          console.warn("[NextAuth jwt] Backend sync OK, got access_token")
          token.backendAccessToken = data.access_token
          token.backendUserRole = data.user?.role
        } catch (error) {
          console.error("[NextAuth jwt] Google sync failed", error)
        }
      }
      return token
    },
    async session({ session, token }) {
      session.backendAccessToken = token.backendAccessToken as string | undefined
      session.backendUserRole = token.backendUserRole as string | undefined
      return session
    },
  },
}

export async function getSession() {
  return await getServerSession(authOptions)
}
