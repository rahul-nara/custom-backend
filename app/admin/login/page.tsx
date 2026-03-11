"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import Image from "next/image";
import { signIn, SignInResponse } from "next-auth/react";
import { API } from "@/config";

export default function AdminLogin() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        try {
            e.preventDefault();
            setLoading(true);
            const response = await fetch(`${API}/admin/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email, password }),
            });
            const data = await response.json();
            console.log(data);
            if (response.ok) {
                const result: SignInResponse | undefined = await signIn("credentials", {
                    email,
                    password,
                    redirect: false,
                });
                if (result?.error) {
                    toast.error(result?.error, {
                        duration: 3000,
                        position: "top-center",
                    });
                    return;
                }
                toast.success("Login successful", {
                    duration: 3000,
                    position: "top-center",
                });
                router.push("/admin");
            } else {
                toast.error(data.error, {
                    duration: 3000,
                    position: "top-center",
                });
            }
        } catch (error) {
            console.error((error as Error).message as string);
            toast.error((error as Error).message as string, {
                duration: 3000,
                position: "top-center",
                style: {
                    background: "#363636",
                    color: "#fff",
                },
                icon: "❌",
            });
        } finally {
            setLoading(false);
        }
    }
    return (
        <div className="flex flex-col items-center justify-center h-screen gap-6">
          <div className="flex flex-col items-center justify-center w-full max-w-sm gap-6 ">
            <div className="w-[150px] h-[30px]">
                <Image src="/images/next.svg" alt="logo" width={150} height={30} />
            </div>
            <form onSubmit={handleSubmit} className="flex flex-col w-full max-w-sm gap-4 border-1 border-gray-100 pt-6 pb-6 pl-6 pr-6 rounded-lg shadow-md" >
                <h2 className="text-2xl font-bold text-center">Login</h2>
                <div className="form-group">
                    <label htmlFor="email" className="block text-sm text-gray-600 mb-2">Email</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-1 rounded-md border-1 border-gray-300 focus:border-blue-500 focus:outline-none" required />
                </div>
                <div className="form-group">
                    <label htmlFor="password" className="block text-sm text-gray-600 mb-2">Password</label>
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-1 rounded-md border-1 border-gray-300 focus:border-blue-500 focus:outline-none" required />
                </div>
                <div className="form-group">
                    <button type="submit" className="w-full p-2 rounded-md bg-blue-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed" disabled={loading || !email || !password} >
                        {loading ? "Please wait…" : "Login"}
                    </button>
                </div>
                <div className="flex items-center justify-between gap-2">
                    <label htmlFor="remember" className="block text-sm text-gray-600 mb-2 flex items-center justify-between gap-2">
                        <input type="checkbox" name="remember" id="remember" className="w-4 h-4 rounded-md border-1 border-gray-300 focus:border-blue-500 focus:outline-none" />Remember me
                    </label>
                    <Link href="/admin/forgot-password" className="text-sm text-gray-600 hover:underline">Forgot password?</Link>
                </div>
            </form>
            <p className="text-center text-sm text-gray-600">
                Don&apos;t have an account?{" "}
                <Link href="/admin/register" className="text-blue-500 font-medium hover:underline">
                Register here
                </Link>
            </p>
          </div>
        </div>
    )
}