"use client"

import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { authClient } from "@/lib/auth-client"
import { XCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function VerifyEmailPage() {
    const searchParams = useSearchParams()
    const router = useRouter()
    const token = searchParams.get("token")
    const [status, setStatus] = useState<"verifying" | "error">("verifying")
    const [errorMessage, setErrorMessage] = useState("")

    useEffect(() => {
        if (!token) {
            setStatus("error")
            setErrorMessage("No verification token found.")
            return
        }

        authClient.verifyEmail({ query: { token } }).then((res) => {
            if (res.error) {
                setStatus("error")
                setErrorMessage(res.error.message || "Verification failed. The link may have expired.")
            } else {
                router.replace("/login?verified=true")
            }
        })
    }, [token, router])

    return (
        <div className="min-h-screen bg-[#060606] text-white flex items-center justify-center px-4">
            <div className="text-center space-y-6 max-w-md w-full">

                {status === "verifying" && (
                    <>
                        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-neutral-800 border border-neutral-700 mx-auto">
                            <Loader2 size={28} className="text-gray-400 animate-spin" />
                        </div>
                        <div className="space-y-2">
                            <h1 className="text-2xl font-black tracking-tighter">Verifying your email...</h1>
                            <p className="text-gray-500 text-sm">Please wait a moment.</p>
                        </div>
                    </>
                )}

                {status === "error" && (
                    <>
                        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 mx-auto">
                            <XCircle size={28} className="text-red-400" />
                        </div>
                        <div className="space-y-2">
                            <p className="text-xs font-black uppercase tracking-[0.3em] text-red-500">Failed</p>
                            <h1 className="text-3xl font-black tracking-tighter">Verification failed</h1>
                            <p className="text-gray-500 text-sm leading-relaxed">{errorMessage}</p>
                        </div>
                        <div className="flex flex-col items-center gap-3">
                            <Button asChild variant="ghost" className="text-gray-400 hover:text-white text-sm">
                                <Link href="/login">Go to login</Link>
                            </Button>
                        </div>
                    </>
                )}

            </div>
        </div>
    )
}
