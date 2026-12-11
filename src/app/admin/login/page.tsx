import { LoginForm } from "@/components/admin/login-form";

export default function AdminLoginPage() {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="wide mb-4 text-2xl font-bold">Entrar no admin</h1>
      <LoginForm />
    </div>
  );
}
