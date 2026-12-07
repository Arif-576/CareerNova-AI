import {auth}from"@clerk/nextjs/server";import{redirect}from"next/navigation";import{isCareerNovaAdmin}from"@/lib/admin-access";import{AdminDashboard}from"@/components/admin-dashboard";
export default async function AdminPage(){const{userId}=await auth();if(!userId)redirect("/sign-in");if(!isCareerNovaAdmin(userId))redirect("/dashboard");return <AdminDashboard/>}
