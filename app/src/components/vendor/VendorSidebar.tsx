
import { 
  LayoutDashboard, 
  Package, 
  UserCheck, 
  ClipboardList,
  ShoppingBag,
  Wallet
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

interface VendorSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const sidebarItems = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    id: "dashboard"
  },
  {
    title: "Browse Catalog",
    icon: ShoppingBag,
    id: "catalog"
  },
  {
    title: "Product Management",
    icon: Package,
    id: "products"
  },
  {
    title: "My Wallet",
    icon: Wallet,
    id: "wallet"
  },
  {
    title: "Vendor User Management",
    icon: UserCheck,
    id: "vendor-users"
  },
  {
    title: "Order History",
    icon: ClipboardList,
    id: "orders"
  }
];

const VendorSidebar = ({ activeTab, onTabChange }: VendorSidebarProps) => {
  return (
    <Sidebar className="w-64">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Vendor Panel</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {sidebarItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    onClick={() => onTabChange(item.id)}
                    isActive={activeTab === item.id}
                    className="w-full justify-start"
                  >
                    <item.icon className="h-4 w-4 mr-2" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
};

export default VendorSidebar;
