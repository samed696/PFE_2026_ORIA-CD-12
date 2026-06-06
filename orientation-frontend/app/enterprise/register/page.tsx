"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { API_BASE_URL } from "@/lib/api/config"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "lib/components/ui/card"
import { Button } from "lib/components/ui/button"
import { Input } from "lib/components/ui/input"
import { Label } from "lib/components/ui/label"
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react"
import { useTranslations } from "@/lib/i18n/context"
import BackToHomeButton from "../../components/navigation/BackToHomeButton"
import Link from "next/link"

export default function EnterpriseRegister() {
  const t = useTranslations()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({
    email: "",
    password: "",
    name: "",
    sector: "",
    location: "",
    website: "",
    contactEmail: "",
    contactPhone: "",
    description: "",
  })
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const res = await fetch(`${API_BASE_URL}/enterprise/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.message || t("enterprisePages.registrationFailed"))
        return
      }

      setSuccess(true)
      setTimeout(() => router.push("/enterprise/login"), 2000)
    } catch (err) {
      setError(t("errors.networkError"))
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
        <Link href="/" className="mb-8 block">
          <Image
            src="/logo-oria.png"
            alt="ORIA Logo"
            width={140}
            height={60}
            priority
            style={{ width: "auto", height: "60px" }}
          />
        </Link>
        <Card className="w-full max-w-md text-center p-8 rounded-3xl border border-green-200 dark:border-green-800">
          <CardTitle className="text-2xl mb-2">{t("enterprise.registerTitle")}</CardTitle>
          <p className="text-slate-500 dark:text-slate-400 mb-4">
            {t("enterprise.registerDesc")}
          </p>
          <Button onClick={() => router.push("/enterprise/login")} className="rounded-xl">
            {t("auth.signIn")}
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex flex-col items-center justify-center p-4">
      <div className="fixed top-4 left-4 z-50">
        <BackToHomeButton />
      </div>
      
      <Link href="/" className="mb-8 block">
        <div className="relative h-20 w-48">
          <Image
            src="/logo-oria.png"
            alt="ORIA Logo"
            fill
            className="object-contain"
            priority
          />
        </div>
      </Link>

      <div className="w-full max-w-2xl">
        <button
          onClick={() => router.push("/")}
          className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 mb-6 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("common.back")}
        </button>

        <Card className="rounded-3xl border border-slate-200/80 shadow-[0_24px_70px_-30px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900/90">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-2xl">{t("enterprise.registerTitle")}</CardTitle>
            <CardDescription className="text-slate-500 dark:text-slate-400">
              {t("enterprise.registerDesc")}
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6">
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">{t("enterprise.companyName")} *</Label>
                  <Input
                    id="name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder={t("enterprisePages.companyPlaceholder")}
                    required
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sector">{t("enterprise.sector")}</Label>
                  <Input
                    id="sector"
                    name="sector"
                    value={form.sector}
                    onChange={handleChange}
                    placeholder={t("enterprise.sector")}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">{t("auth.email")} *</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder={t("auth.email")}
                    required
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">{t("auth.password")} *</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={handleChange}
                      placeholder={t("auth.password")}
                      required
                      minLength={8}
                      className="rounded-xl pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="location">{t("enterprise.location")}</Label>
                  <Input
                    id="location"
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder={t("enterprise.location")}
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="website">{t("enterprise.website")}</Label>
                  <Input
                    id="website"
                    name="website"
                    value={form.website}
                    onChange={handleChange}
                    placeholder={t("enterprise.website")}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contactEmail">{t("enterprise.contactEmail")}</Label>
                  <Input
                    id="contactEmail"
                    name="contactEmail"
                    type="email"
                    value={form.contactEmail}
                    onChange={handleChange}
                    placeholder={t("enterprise.contactEmail")}
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactPhone">{t("enterprise.contactPhone")}</Label>
                  <Input
                    id="contactPhone"
                    name="contactPhone"
                    value={form.contactPhone}
                    onChange={handleChange}
                    placeholder={t("enterprise.contactPhone")}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">{t("enterprise.description")}</Label>
                <textarea
                  id="description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder={t("enterprise.description")}
                  className="w-full min-h-[80px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl h-11 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("common.loading")}
                  </span>
                ) : (
                  t("enterprise.createAccount")
                )}
              </Button>
            </form>

            <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-4">
              {t("auth.hasAccount")}{" "}
              <button onClick={() => router.push("/enterprise/login")} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
                {t("auth.signInLink")}
              </button>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}