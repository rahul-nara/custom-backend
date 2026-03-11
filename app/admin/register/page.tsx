"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import Image from "next/image";
import { API } from "@/config";

export default function AdminLogin() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [role, setRole] = useState("user");

    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        try {
            e.preventDefault();
            setLoading(true);
            const response = await fetch(`${API}/admin/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ name, email, password, role }),
            });
            const data = await response.json();
            if (response.ok) {
                toast.success(data.success, {
                    duration: 3000,
                    position: "top-center",
                    style: {
                        background: "#363636",
                        color: "#fff",
                    },
                    icon: "🎉",
                });
                router.push("/admin/login");
            } else {
                toast.error(data.err, {
                    duration: 3000,
                    position: "top-center",
                    style: {
                        background: "#363636",
                        color: "#fff",
                    },
                    icon: "❌",
                });
            }
        } catch (err) {
            console.error((err as Error).message);
            toast.error((err as Error).message, {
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
        <div className="flex flex-col items-center justify-center h-screen gap-6 px-4">
          <div className="w-[150px] h-[30px]">
            <Image src="/images/next.svg" alt="logo" width={150} height={30} />
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col w-full max-w-sm gap-4 border-1 border-gray-100 pt-6 pb-6 pl-6 pr-6 rounded-lg shadow-md" >
            <h2 className="text-2xl font-bold text-center">Register</h2>
            <div className="form-group">
                <label htmlFor="name" className="block text-sm text-gray-600 mb-2">Name</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full p-1 rounded-md border-1 border-gray-300 focus:border-blue-500 focus:outline-none" required />
            </div>
            <div className="form-group">
                <label htmlFor="email" className="block text-sm text-gray-600 mb-2">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full p-1 rounded-md border-1 border-gray-300 focus:border-blue-500 focus:outline-none" required />
            </div>
            <div className="form-group">
                <label htmlFor="role" className="block text-sm text-gray-600 mb-2">User Role</label>
                <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full p-1 rounded-md border-1 border-gray-300 focus:border-blue-500 focus:outline-none" required>
                    <option value="admin">Admin</option>
                    <option value="editor">Editor</option>
                    <option value="user" selected>User</option>
                </select>
            </div>
            <div className="form-group">
                <label htmlFor="password" className="block text-sm text-gray-600 mb-2">Password</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-1 rounded-md border-1 border-gray-300 focus:border-blue-500 focus:outline-none" required />
            </div>
            <div className="form-group">
                <button type="submit" className="w-full p-2 rounded-md bg-blue-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed" disabled={loading || !name || !email || !password} >
                    {loading ? "Please wait…" : "Register"}
                </button>
            </div>
          </form>
          <p className="text-center text-sm text-gray-600">
            Already have an account?{" "}
            <Link href="/admin/login" className="text-blue-500 font-medium hover:underline">
              Login here
            </Link>
          </p>
        </div>
    )
}