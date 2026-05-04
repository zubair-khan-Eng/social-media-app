import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import * as authApi from "../api/auth";
import { useAppDispatch } from "../store/hooks";
import { setCredentials } from "../store/slices/authSlice";

const schema = z
  .object({
    username: z.string().min(2).max(32),
    email: z.string().email(),
    password: z.string().min(8).max(128),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords must match",
    path: ["confirm"],
  });

type FormValues = z.infer<typeof schema>;

export function RegisterPage(): React.ReactElement {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues): Promise<void> {
    try {
      const data = await authApi.register(values.username, values.email, values.password);
      dispatch(setCredentials({ token: data.token, user: data.user }));
      toast.success("Account created!");
      navigate("/", { replace: true });
    } catch (e: unknown) {
      const msg =
        (e as { userMessage?: string })?.userMessage ??
        (e as Error)?.message ??
        "Registration failed";
      toast.error(msg);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative z-10 w-full max-w-md"
    >
      <GlassCard className="p-8">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-2xl gradient-accent shadow-lg shadow-violet-500/40" />
          <h1 className="text-2xl font-bold tracking-tight">Join Nebula</h1>
          <p className="text-muted mt-2 text-sm">Create an account in seconds</p>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Username</label>
            <input
              className="nebula-field-auth"
              {...register("username")}
            />
            {errors.username && (
              <p className="mt-1 text-xs text-rose-400">{errors.username.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Email</label>
            <input
              type="email"
              autoComplete="email"
              className="nebula-field-auth"
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-400">{errors.email.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Password</label>
            <input
              type="password"
              autoComplete="new-password"
              className="nebula-field-auth"
              {...register("password")}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-400">{errors.password.message}</p>
            )}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Confirm password</label>
            <input
              type="password"
              autoComplete="new-password"
              className="nebula-field-auth"
              {...register("confirm")}
            />
            {errors.confirm && (
              <p className="mt-1 text-xs text-rose-400">{errors.confirm.message}</p>
            )}
          </div>
          <Button type="submit" className="mt-2 w-full" disabled={isSubmitting}>
            {isSubmitting ? "Creating…" : "Create account"}
          </Button>
        </form>
        <p className="text-muted mt-8 text-center text-sm">
          Already have an account?{" "}
          <Link className="font-semibold text-violet-600 hover:underline dark:text-violet-300" to="/login">
            Sign in
          </Link>
        </p>
      </GlassCard>
    </motion.div>
  );
}
