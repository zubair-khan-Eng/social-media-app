import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import * as usersApi from "../api/users";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { setUser } from "../store/slices/authSlice";
import { setTheme } from "../store/slices/uiSlice";
import { useAuth } from "../hooks/useAuth";
import { cn } from "../utils/cn";

const profileSchema = z.object({
  username: z.string().min(2).max(32),
  bio: z.string().max(500).optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8),
    confirm: z.string(),
  })
  .refine((d) => d.newPassword === d.confirm, { message: "Must match", path: ["confirm"] });

export function SettingsPage(): React.ReactElement {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((s) => s.ui.theme);
  const { user } = useAuth();

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { username: user?.username ?? "", bio: user?.bio ?? "" },
  });

  const passForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirm: "" },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({ username: user.username, bio: user.bio ?? "" });
    }
  }, [user, profileForm]);

  function apiErr(e: unknown, fallback: string): string {
    return (
      (e as { userMessage?: string })?.userMessage ??
      (e as Error)?.message ??
      fallback
    );
  }

  async function onProfile(values: z.infer<typeof profileSchema>): Promise<void> {
    try {
      const { user: u } = await usersApi.updateProfile(values);
      dispatch(setUser(u));
      toast.success("Profile updated");
    } catch (e: unknown) {
      toast.error(apiErr(e, "Could not update"));
    }
  }

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { user: u } = await usersApi.updateAvatar(file);
      dispatch(setUser(u));
      toast.success("Avatar updated");
    } catch (err: unknown) {
      toast.error(apiErr(err, "Could not upload"));
    }
  }

  async function onPassword(values: z.infer<typeof passwordSchema>): Promise<void> {
    try {
      await usersApi.changePassword(values.currentPassword, values.newPassword);
      toast.success("Password changed");
      passForm.reset();
    } catch (e: unknown) {
      toast.error(apiErr(e, "Could not change password"));
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-8 pb-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted text-sm">Profile and security</p>
        </div>
        <div
          className="flex gap-1 rounded-xl border border-[color:var(--ui-border)] bg-[color:var(--ui-chip-inactive-bg)] p-1"
          role="group"
          aria-label="Theme"
        >
          <button
            type="button"
            onClick={() => dispatch(setTheme("dark"))}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-medium transition-colors",
              theme === "dark"
                ? "gradient-accent text-white shadow-md"
                : "text-muted hover:bg-[color:var(--ui-hover)] hover:text-[var(--text-primary)]"
            )}
          >
            Dark
          </button>
          <button
            type="button"
            onClick={() => dispatch(setTheme("light"))}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-medium transition-colors",
              theme === "light"
                ? "gradient-accent text-white shadow-md"
                : "text-muted hover:bg-[color:var(--ui-hover)] hover:text-[var(--text-primary)]"
            )}
          >
            Light
          </button>
        </div>
      </header>

      <GlassCard className="space-y-4 p-6">
        <h2 className="font-semibold">Avatar</h2>
        <label className="block">
          <input type="file" accept="image/*" className="hidden" onChange={(e) => void onAvatar(e)} />
          <span className="inline-flex cursor-pointer rounded-xl border border-[color:var(--ui-border-strong)] px-4 py-2 text-sm font-medium hover:bg-[color:var(--ui-hover)]">
            Upload new photo
          </span>
        </label>
      </GlassCard>

      <GlassCard className="space-y-4 p-6">
        <h2 className="font-semibold">Profile</h2>
        <form className="space-y-4" onSubmit={profileForm.handleSubmit(onProfile)}>
          <div>
            <label className="mb-1 block text-sm font-medium">Username</label>
            <input className="nebula-field" {...profileForm.register("username")} />
            {profileForm.formState.errors.username && (
              <p className="mt-1 text-xs text-rose-400">
                {profileForm.formState.errors.username.message}
              </p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Bio</label>
            <textarea rows={4} className="nebula-field-textarea" {...profileForm.register("bio")} />
          </div>
          <Button type="submit">Save profile</Button>
        </form>
      </GlassCard>

      <GlassCard className="space-y-4 p-6">
        <h2 className="font-semibold">Password</h2>
        <form className="space-y-4" onSubmit={passForm.handleSubmit(onPassword)}>
          <div>
            <label className="mb-1 block text-sm font-medium">Current password</label>
            <input type="password" className="nebula-field" {...passForm.register("currentPassword")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">New password</label>
            <input type="password" className="nebula-field" {...passForm.register("newPassword")} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Confirm new password</label>
            <input type="password" className="nebula-field" {...passForm.register("confirm")} />
            {passForm.formState.errors.confirm && (
              <p className="mt-1 text-xs text-rose-400">{passForm.formState.errors.confirm.message}</p>
            )}
          </div>
          <Button type="submit">Update password</Button>
        </form>
      </GlassCard>
    </div>
  );
}
