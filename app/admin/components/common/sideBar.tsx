"use client";

import { useState, useRef, useLayoutEffect } from "react";
import { IoIosArrowDown } from "react-icons/io";
import { menuItems } from "@/app/admin/components/common/sideBarMenuItems";
import { useAdminTab } from "@/app/admin/context/AdminTabContext";
import type { TabId } from "@/app/admin/context/AdminTabContext";

const linkClass = (active: boolean) =>
  `flex items-center gap-2 w-full pt-2 pb-2 pl-2 pr-2 transition-all duration-300 ${
    active ? "text-blue-600 bg-blue-50" : "text-gray-500 hover:text-blue-500 hover:bg-gray-100"
  }`;

export default function AdminSidebar() {
  const { activeTabId, setActiveTabId } = useAdminTab();
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [submenuHeights, setSubmenuHeights] = useState<Record<string, number>>({});
  const submenuRefs = useRef<Record<string, HTMLUListElement | null>>({});

  useLayoutEffect(() => {
    if (!activeMenu) return;
    const el = submenuRefs.current[activeMenu];
    if (el) setSubmenuHeights((prev) => ({ ...prev, [activeMenu]: el.scrollHeight }));
  }, [activeMenu]);

  const toggleMenu = (label: string) => {
    setActiveMenu((prev) => (prev === label ? null : label));
  };

  const handleTab = (tabId: TabId) => setActiveTabId(tabId);

  return (
    <aside className="relative w-[250px] flex-shrink-0 flex flex-col h-full min-h-0 bg-white border-r border-gray-200">
      <ul className="flex flex-col flex-1 min-h-0 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.label} className="border-b border-gray-100">
              {!item.children ? (
                <button
                  type="button"
                  onClick={() => item.tabId && handleTab(item.tabId)}
                  className={`${linkClass(activeTabId === item.tabId)} w-full text-left pt-4 pb-4`}
                >
                  {Icon && <Icon className="text-[17px]" />}
                  <span className="text-[14px] font-medium">{item.label}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => toggleMenu(item.label)}
                    className="flex items-center justify-between w-full text-gray-500 hover:text-blue-500 pt-4 pb-4 pl-2 pr-2 hover:bg-gray-100 transition-all duration-300"
                  >
                    <div className="flex items-center gap-2">
                      {Icon && <Icon className="text-[17px]" />}
                      <span className="text-[14px] font-medium">{item.label}</span>
                    </div>
                    <IoIosArrowDown
                      className={`transition-transform duration-300 ${activeMenu === item.label ? "rotate-180" : ""}`}
                    />
                  </button>
                  <ul
                    ref={(el) => { submenuRefs.current[item.label] = el; }}
                    style={{
                      height: activeMenu === item.label ? submenuHeights[item.label] ?? 0 : 0,
                      transition: "height 300ms ease",
                      overflow: "hidden",
                    }}
                  >
                    {item.children.map((subItem) => (
                      <li key={subItem.label}>
                        <button
                          type="button"
                          onClick={() => handleTab(subItem.tabId)}
                          className={`${linkClass(activeTabId === subItem.tabId)} block w-full pl-4 pr-2 pt-4 pb-4 text-left`}
                        >
                          <span className="text-[14px] font-medium">{subItem.label}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <div className="bg-gray-100 p-4">
        <p className="text-gray-500 text-[12px]">Version 1.0.0</p>
      </div>
    </aside>
  );
}