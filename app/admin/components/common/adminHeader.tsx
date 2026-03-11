"use client";
import Link from "next/link";
import Image from "next/image";
import { FiUser } from "react-icons/fi";
import { IoLogOutOutline } from "react-icons/io5";
import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useAdminTab } from "@/app/admin/context/AdminTabContext";
import { IoIosArrowDown } from "react-icons/io";

export default function AdminHeader() {
    const [menuOpen, setMenuOpen] = useState(false);

    const { data: session, status } = useSession();
    const user = session?.user as { name?: string; email?: string; role?: string; image?: string } | undefined;
    const handleLogout = async () => {
        await signOut({ callbackUrl: "/admin/login" });    
    }
    const { setActiveTabId } = useAdminTab();
    const handleProfile = () => {
        setActiveTabId("user-profile");
        setMenuOpen(false);
    }
    return (
        <header className="flex flex-row items-center justify-between pt-3 pb-3 pl-4 pr-4 bg-white shadow-md gap-4 z-10">
            <div className="w-[230px] shrink-0">
                <Link href="/" className="w-[150px] h-[30px] block">
                <Image src="/images/next.svg" alt="logo" width={150} height={30} className="w-full h-full object-contain" />
                </Link>
            </div>
            <div className="relative">
            {status === "loading" && (
              <div className="w-10 h-10 rounded-full bg-gray-200 animate-pulse" />
            )}
            {status !== "loading" && (
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center justify-center cursor-pointer gap-2"
              aria-expanded={menuOpen}
              aria-haspopup="true"
            >
              <div className="w-10 h-10 rounded-full bg-gray-200 animate-pulse focus:outline-none focus:ring-2 focus:ring-blue-500 overflow-hidden border-1 border-gray-300">
                {user?.image ? (
                  <Image
                    src={user.image}
                    alt={user.name ?? "User"}
                    className="w-full h-full object-cover rounded-full"
                    width={40}
                    height={40}
                  />
                ) : (
                  <Image
                    src={`/images/default-avatar.png`}
                    alt="default avatar"
                    width={40}
                    height={40}
                    className="w-full h-full object-cover rounded-full"
                  />
                )}
              </div>
              <span className="text-sky-500 text-[14px] font-bold">{user?.name?.charAt(0).toUpperCase() + (user?.name?.slice(1) ?? "")}</span>
              <IoIosArrowDown className={`transition-transform duration-300 ${menuOpen ? "rotate-180" : ""}`} />
            </button>
            )}
                {menuOpen && (
                <ul className={`absolute right-0 top-[calc(100%+11px)] w-50 flex flex-col bg-white shadow-md p-2 rounded-md z-20 border border-gray-100
                transform transition-all duration-300 ease-out origin-top
                ${ menuOpen ? "opacity-100 translate-y-0 scale-100" : "opacity-0 -translate-y-2 scale-95 pointer-events-none"}`} >
                    <li className="border-b border-gray-100 flex flex-row items-center gap-2 pb-2">
                      <Image src={user?.image ?? "/images/default-avatar.png"} alt={user?.name ?? "User"} width={30} height={30} className="object-cover rounded-full rounded-full border-1 border-gray-300" />
                      <div className="flex flex-col">
                        <p className="text-gray-500 text-[14px] font-bold">{user?.role?.charAt(0).toUpperCase() + (user?.role?.slice(1) ?? "")}</p>
                        <p className="text-sky-500 text-[12px]">{user?.email ?? "—"}</p>
                      </div>
                    </li>
                  <li className="border-b border-gray-100">
                    <button className="text-gray-500 flex flex-row items-center w-full gap-2 hover:text-blue-500 text-[14px] font-bold py-3 px-2 rounded hover:bg-gray-50 cursor-pointer" onClick={handleProfile} >
                      <FiUser className="text-[17px]" />
                      Profile
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={handleLogout} className="text-white font-bold bg-red-500 inline-flex flex-row items-center gap-2 hover:bg-blue-500 text-[14px] py-2 px-2 rounded w-full text-left cursor-pointer" >
                      <IoLogOutOutline className="text-[17px]" />
                      Logout
                    </button>
                  </li>
                </ul>
                )}
          </div>
        </header>
    )
}