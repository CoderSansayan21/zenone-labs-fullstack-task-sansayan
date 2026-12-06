"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-provider";
import { loginSchema, registerSchema, type LoginValues, type RegisterValues } from "@/lib/validation/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Mode = "login" | "register";

export function AuthForm({ mode }: { mode: Mode }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string[]>([]);
  const form = useForm<LoginValues | RegisterValues>({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema),
    defaultValues: isRegister ? { name: "", email: "", password: "" } : { email: "", password: "" },
    shouldFocusError: true,
  });
  const { errors, isSubmitting } = form.formState;
  const nameError = isRegister ? (errors as FieldErrors<RegisterValues>).name : undefined;

  const focusFirstError = (invalidErrors: FieldErrors<LoginValues | RegisterValues>) => {
    const first = Object.keys(invalidErrors)[0] as keyof (LoginValues | RegisterValues) | undefined;
    if (first) form.setFocus(first);
  };

  async function onSubmit(values: LoginValues | RegisterValues) {
    setFormError([]);
    try {
      if (isRegister) await register(values as RegisterValues);
      else await login(values as LoginValues);
    } catch (error) {
      if (!(error instanceof ApiError)) return setFormError(["Something went wrong. Please try again."]);
      if (error.status === 409) form.setError("email", { type: "server", message: error.messages[0] });
      else if (error.status === 401) setFormError(["Invalid email or password"]);
      else if (error.status === 400) setFormError(error.messages);
      else if (error.status === 429) setFormError(["Too many attempts. Please wait a minute."]);
      else if (error.status === 0) setFormError(error.messages);
      else setFormError(error.messages);
    }
  }

  const passwordError = errors.password?.message;
  return (
    <Card className="border-border/80 bg-surface/95 shadow-[0_30px_80px_-38px_rgb(15_58_54_/_0.55)] backdrop-blur">
      <CardHeader className="text-center">
        <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-[0.9rem] bg-primary text-primary-foreground shadow-lg shadow-primary/20"><span aria-hidden="true" className="text-lg font-bold">T</span></div><p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">TaskFlow</p>
        <CardTitle className="mt-2 text-[1.7rem] tracking-tight">{isRegister ? "Create your account" : "Welcome back"}</CardTitle>
        <CardDescription>{isRegister ? "Start organizing your work with TaskFlow." : "Sign in to continue to your tasks."}</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit, focusFirstError)} noValidate>
          {formError.length > 0 ? <div role="alert" className="rounded-control border border-danger/30 bg-danger-soft p-3 text-sm leading-6 text-danger">{formError.length === 1 ? formError[0] : <ul className="list-disc space-y-1 pl-5">{formError.map((message) => <li key={message}>{message}</li>)}</ul>}</div> : null}
          {isRegister ? <div className="space-y-2"><Label htmlFor="name">Name</Label><Input id="name" autoComplete="name" aria-invalid={Boolean(nameError)} aria-describedby={nameError ? "name-error" : undefined} {...form.register("name" as const)} />{nameError ? <p id="name-error" className="text-sm text-danger">{nameError.message}</p> : null}</div> : null}
          <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} {...form.register("email")} />{errors.email ? <p id="email-error" className="text-sm text-danger">{errors.email.message}</p> : null}</div>
          <div className="space-y-2"><Label htmlFor="password">Password</Label><div className="relative"><Input id="password" type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} aria-invalid={Boolean(passwordError)} aria-describedby={passwordError ? "password-error" : undefined} className="pr-12" {...form.register("password")} /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-control text-muted-foreground hover:bg-surface-muted" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}</button></div>{passwordError ? <p id="password-error" className="text-sm text-danger">{passwordError}</p> : null}</div>
          <Button type="submit" className="w-full" loading={isSubmitting}>{isRegister ? "Create account" : "Sign in"}</Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">{isRegister ? "Already have an account?" : "New to TaskFlow?"}{" "}<Link className="font-semibold text-primary underline-offset-4 hover:underline" href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></p>
      </CardContent>
    </Card>
  );
}
