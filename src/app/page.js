import { redirect } from "next/navigation";

// The app's entry point: everyone lands on the staff dashboard (the
// middleware already bounced unauthenticated visitors to /login).
export default function Home() {
  redirect("/dashboard");
}
