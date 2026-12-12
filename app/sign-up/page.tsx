import { redirect } from "next/navigation"

// No sign-up anymore: opening the app goes straight in.
export default function SignUpPage() {
  redirect("/")
}
