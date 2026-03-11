"use client";

import ProfileForm, { type ProfileFormInitialValues } from "@/app/admin/components/common/ProfileForm";
import { useSession } from "next-auth/react";

type SessionUser = {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  image?: string;
  description?: string;
  createdAt?: string;
};

export default function ProfileTab() {
  const { data: session, status, update: updateSession } = useSession();
  const user = session?.user as SessionUser | undefined;

  const initialValues: ProfileFormInitialValues = {
    name: user?.name ?? "",
    email: user?.email ?? "",
    role: user?.role ?? "user",
    image: user?.image ?? "",
    description: user?.description ?? "No description provided",
  };

  if (status !== "authenticated" || !user?.id) {
    return (
      <div className="p-4">
        <h1 className="text-2xl font-semibold mb-4">User&apos;s Profile</h1>
        <p className="text-gray-600">Please log in to manage your profile.</p>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-4">User&apos;s Profile</h1>
      <p className="text-gray-600 mb-6">Manage the user&apos;s profile settings.</p>
      <ProfileForm
        userId={user.id}
        initialValues={initialValues}
        onSuccess={async () => {
        await updateSession();
      }}
        showPreview
        createdAt={user.createdAt}
        submitLabel="Update Profile"
      />
    </div>
  );
}
