"use client";

import type { ComponentType } from "react";
import type { TabId } from "@/app/admin/context/AdminTabContext";
import DashboardTab from "./DashboardTab";
import AllPagesTab from "./AllPagesTab";
import AllPostsTab from "./AllPostsTab";
import CategoriesTab from "./CategoriesTab";
import TagsTab from "./TagsTab";
import AllProductsTab from "./AllProductsTab";
import ProductCategoriesTab from "./ProductCategoriesTab";
import ProductTagsTab from "./ProductTagsTab";
import CommentsTab from "./CommentsTab";
import LogsTab from "./LogsTab";
import ReportsTab from "./ReportsTab";
import NotificationsTab from "./NotificationsTab";
import LogoutTab from "./LogoutTab";
import GeneralTab from "./GeneralTab";
import UsersListTab from "./UsersListTab";
import ProfileTab from "./ProfileTab";
import MenusTab from "./MenusTab";
import AffiliateTab from "./AffiliateTab";

const TAB_COMPONENTS: Record<TabId, ComponentType> = {
  dashboard: DashboardTab,
  "all-posts": AllPostsTab,
  categories: CategoriesTab,
  tags: TagsTab,
  "all-products": AllProductsTab,
  "product-categories": ProductCategoriesTab,
  "product-tags": ProductTagsTab,
  "all-pages": AllPagesTab,
  menus: MenusTab,
  comments: CommentsTab,
  affiliate: AffiliateTab,
  logs: LogsTab,
  reports: ReportsTab,
  notifications: NotificationsTab,
  general: GeneralTab,
  users: UsersListTab,
  "user-profile": ProfileTab,
  logout: LogoutTab,
};

export function AdminTabContent({ activeTabId }: { activeTabId: TabId }) {
  const Component = TAB_COMPONENTS[activeTabId];
  return Component ? <Component /> : null;
}
