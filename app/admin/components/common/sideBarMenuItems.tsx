import { IconType } from "react-icons";
import { IoIosNotificationsOutline } from "react-icons/io";
import { IoSettingsOutline } from "react-icons/io5";
import { TbLogs, TbReportSearch, TbClick } from "react-icons/tb";
import { FaRegComments } from "react-icons/fa";
import { LuLayoutDashboard } from "react-icons/lu";
import { BsSignpostSplit } from "react-icons/bs";
import type { TabId } from "@/app/admin/context/AdminTabContext";
import { SiCloudflarepages } from "react-icons/si";
import { TiPinOutline } from "react-icons/ti";
import { IoListOutline } from "react-icons/io5";

export interface SubMenuItem {
  label: string;
  tabId: TabId;
}

export interface MenuItem {
  icon?: IconType;
  label: string;
  tabId?: TabId;
  children?: SubMenuItem[];
}

export const menuItems: MenuItem[] = [
  { label: "Dashboard", icon: LuLayoutDashboard, tabId: "dashboard" },
  {
    label: "Posts",
    icon: BsSignpostSplit,
    children: [
      { label: "All Posts", tabId: "all-posts" },
      { label: "Categories", tabId: "categories" },
      { label: "Tags", tabId: "tags" },
    ],
  },
  {
    label: "Products",
    icon: TiPinOutline,
    children: [
      { label: "All Products", tabId: "all-products" },
      { label: "Categories", tabId: "product-categories" },
      { label: "Tags", tabId: "product-tags" },
    ],
  },
  {
    label: "Pages",
    icon: SiCloudflarepages,
    children: [
      { label: "All Pages", tabId: "all-pages" },
    ],
  },
  { label: "Menus", icon: IoListOutline, tabId: "menus" },
  { label: "Comments", icon: FaRegComments, tabId: "comments" },
  { label: "Settings", 
    icon: IoSettingsOutline, 
    children: [
      { label: "General", tabId: "general" },
      { label: "User Profile", tabId: "user-profile" },
      { label: "Users", tabId: "users" },
    ],
  },
  { label: "Affiliate Tracking", icon: TbClick, tabId: "affiliate" },
  { label: "Logs", icon: TbLogs, tabId: "logs" },
  { label: "Reports", icon: TbReportSearch, tabId: "reports" },
  { label: "Notifications", icon: IoIosNotificationsOutline, tabId: "notifications" },
];
