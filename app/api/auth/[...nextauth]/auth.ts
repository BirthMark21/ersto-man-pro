import NextAuth, { type NextAuthOptions } from "next-auth"
import GoogleProvider from "next-auth/providers/google"
import CredentialsProvider from "next-auth/providers/credentials"
import { MongoDBAdapter } from "@next-auth/mongodb-adapter"
import bcrypt from "bcrypt"
import clientPromise from "@/lib/mongodb"

export const authOptions: NextAuthOptions = {
  // Remove adapter for JWT strategy - faster and doesn't require DB on every request
  // adapter: MongoDBAdapter(clientPromise),
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        emailOrPhone: { label: "Email or Phone", type: "text" },
        password: { label: "Password", type: "password" },
        loginMethod: { label: "Login Method", type: "text" },
      },
      async authorize(credentials): Promise<any> {
        if (!credentials?.emailOrPhone || !credentials?.password) {
          return null
        }
        try {
          const client = await clientPromise
          const db = client.db()
          
          // Determine if login is by email or phone
          const loginMethod = credentials.loginMethod || (credentials.emailOrPhone.includes("@") ? "email" : "phone")
          const query = loginMethod === "email" 
            ? { email: credentials.emailOrPhone }
            : { phoneNumber: credentials.emailOrPhone }
          
          // Use projection to only fetch needed fields
          const user = await db.collection("users").findOne(
            query,
            { projection: { email: 1, password: 1, role: 1, _id: 1, name: 1, phoneNumber: 1 } }
          )
          if (!user || !user.password) {
            return null
          }
          const isPasswordValid = await bcrypt.compare(credentials.password, user.password)
          if (!isPasswordValid) {
            return null
          }
          // Return only necessary fields
          return {
            id: user._id?.toString() || user.id,
            _id: user._id,
            email: user.email,
            role: user.role,
            name: user.name,
          }
        } catch (error) {
          console.error("Auth error:", error)
          return null
        }
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  jwt: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        // Set user ID from MongoDB _id or existing id
        const userId = user._id?.toString() || user.id || token.sub
        token.id = userId
        token.sub = userId // Ensure sub is set for session callback
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      if (session.user && token) {
        // Get user ID from token (id or sub)
        const userId = (token.id as string) || (token.sub as string)
        if (userId) {
          session.user.id = userId
        }
        session.user.role = (token.role as string) || ""
      }
      return session
    },
  },
  pages: {
    signIn: "/auth/signin",
  },
}

export default NextAuth(authOptions)

