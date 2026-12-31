import { RegisterForm } from "./form";
export default function Register() {
  return <RegisterForm siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null} />;
}
