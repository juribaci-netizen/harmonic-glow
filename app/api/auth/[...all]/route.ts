import { NextResponse } from "next/server"

// No sign-in anymore: auth endpoints are closed so no new accounts
// can be created against the shared dataset.
const gone = () => NextResponse.json({ error: "Sign-in is disabled" }, { status: 404 })

export const GET = gone
export const POST = gone
