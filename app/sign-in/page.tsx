import { redirect } from "next/navigation"

// No sign-in anymore: opening the app goes straight in.
export default function SignInPage() {
  redirect("/")
}
