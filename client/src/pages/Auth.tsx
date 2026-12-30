import { useState } from "react";
import type { FormEvent, ChangeEvent } from "react";
import { Link2, Loader2, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import type { User, AuthFormData } from "../types/auth.types";
import api from "../services/api";

interface AuthFormProps {
  onLogin: (user: User) => void;
}

type Field = "name" | "email" | "password";
type Errors = Partial<Record<Field, string>>;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500";

function validateField(field: Field, value: string, isLogin: boolean): string {
  if (field === "name") {
    const name = value.trim();
    if (!name) return "Enter your full name.";
    if (name.length < 2 || name.length > 50)
      return "Name must be 2 to 50 characters.";
    if (!/^[\p{L}\p{M} .'-]+$/u.test(name))
      return "Use only letters, spaces, periods, apostrophes and hyphens.";
  }

  if (field === "email") {
    const email = value.trim();
    if (!email) return "Enter your email address.";
    if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email))
      return "Enter a valid email, such as john@example.com";
  }

  if (field === "password") {
    if (!value) return "Enter your password.";
    // Strength rules apply only to new accounts, so existing users can still sign in.
    if (!isLogin) {
      if (value.length < 8 || value.length > 64)
        return "Password must be 8 to 64 characters.";
      if (!/[A-Za-z]/.test(value) || !/\d/.test(value))
        return "Include at least one letter and one number.";
    }
  }

  return "";
}

function AuthForm({ onLogin }: AuthFormProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formData, setFormData] = useState<AuthFormData>({
    name: "",
    email: "",
    password: "",
  });

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const switchMode = () => {
    setIsLogin((prev) => !prev);
    setErrors({});
    setShowPassword(false);
    setFormData((prev) => ({ ...prev, password: "" }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const name = formData.name.trim();
    const email = formData.email.trim();
    const { password } = formData;

    const nextErrors: Errors = {
      name: isLogin ? "" : validateField("name", name, isLogin),
      email: validateField("email", email, isLogin),
      password: validateField("password", password, isLogin),
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setLoading(true);

    try {
      if (isLogin) {
        const response = await api.post("/auth/login", { email, password });
        const result = response.data.data ?? response.data;
        localStorage.setItem("accessToken", result.accessToken);
        onLogin(result.user);
        toast.success("Welcome back!");
      } else {
        await api.post("/users/register", { name, email, password });
        toast.success("Account created successfully. Please log in.");
        setIsLogin(true);
        setShowPassword(false);
        setFormData({ name: "", email, password: "" });
      }
    } catch (error: unknown) {
      const serverMessage = (
        error as { response?: { data?: { message?: string | string[] } } }
      ).response?.data?.message;

      toast.error(
        Array.isArray(serverMessage)
          ? serverMessage.join(", ")
          : serverMessage || "Something went wrong",
      );
    } finally {
      setLoading(false);
    }
  };

  // Shared props for the three inputs.
  const inputProps = (field: Field) => ({
    id: field,
    name: field,
    value: formData[field],
    onChange: handleChange,
    onBlur: () => {
      if (formData[field]) {
        setErrors((prev) => ({
          ...prev,
          [field]: validateField(field, formData[field], isLogin),
        }));
      }
    },
    "aria-invalid": !!errors[field],
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
    className: `w-full rounded-full border px-5 py-3 ${focusRing} ${
      errors[field] ? "border-rose-500" : "border-violet-200"
    } ${field === "password" ? "pr-14" : ""}`,
  });

  const errorText = (field: Field) =>
    errors[field] && (
      <p
        id={`${field}-error`}
        role="alert"
        className="mt-1 px-5 text-sm text-rose-600"
      >
        {errors[field]}
      </p>
    );

  return (
    <div className="min-h-screen bg-[#f1f0fb] text-slate-900">
      <header className="bg-[#1d1650] text-white px-4 pt-6 pb-28">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-2 text-xl font-bold tracking-tight">
            <Link2 size={26} className="text-[#ffd84d]" />
            SnapLink
          </div>
          <h1 className="mt-10 text-center text-4xl sm:text-5xl font-extrabold tracking-tight">
            Make a long link short
          </h1>
          <p className="mt-3 text-center text-violet-200">
            {isLogin
              ? "Sign in to manage your links"
              : "Create your SnapLink account"}
          </p>
        </div>
      </header>

      <main className="px-4 pb-10">
        <div className="mx-auto -mt-16 w-full max-w-md rounded-3xl bg-white p-6 sm:p-8">
          <h2 className="mb-5 text-2xl font-bold">
            {isLogin ? "Sign in" : "Create account"}
          </h2>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {!isLogin && (
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-medium mb-2"
                >
                  Full name
                </label>
                <input
                  {...inputProps("name")}
                  type="text"
                  autoComplete="name"
                  maxLength={50}
                  placeholder="John Doe"
                />
                {errorText("name")}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2">
                Email address
              </label>
              <input
                {...inputProps("email")}
                type="email"
                autoComplete="email"
                placeholder="john@example.com"
              />
              {errorText("email")}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  {...inputProps("password")}
                  type={showPassword ? "text" : "password"}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  maxLength={64}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-slate-500 hover:bg-violet-100 hover:text-violet-700 ${focusRing}`}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errorText("password")}
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full flex items-center justify-center gap-2 rounded-full bg-[#ffd84d] py-3 font-bold text-[#1d1650] hover:bg-[#ffe27a] disabled:opacity-60 ${focusRing}`}
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              {loading
                ? "Please wait..."
                : isLogin
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            {isLogin ? "Don't have an account?" : "Already have an account?"}
            <button
              type="button"
              onClick={switchMode}
              disabled={loading}
              className={`ml-2 rounded font-semibold text-violet-700 hover:underline ${focusRing}`}
            >
              {isLogin ? "Register" : "Sign in"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}

export default AuthForm;
