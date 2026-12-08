// import React, { useState } from "react";
// import AdminLayout from "@/components/admin/AdminLayout";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Button } from "@/components/ui/button";
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableHeader,
//   TableRow,
// } from "@/components/ui/table";
// import {
//   Dialog,
//   DialogContent,
//   DialogDescription,
//   DialogFooter,
//   DialogHeader,
//   DialogTitle,
//   DialogTrigger,
// } from "@/components/ui/dialog";
// import { Input } from "@/components/ui/input";
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from "@/components/ui/select";
// import { Badge } from "@/components/ui/badge";
// import {
//   Search,
//   UserPlus,
//   Edit2,
//   Trash2,
//   ArrowUpRight,
//   ArrowDownRight,
//   Download,
//   Filter,
//   MoreHorizontal,
//   Mail,
//   Ban,
//   CheckCircle,
//   Eye,
//   Phone,
//   Building2,
//   Clock,
// } from "lucide-react";
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuLabel,
//   DropdownMenuSeparator,
//   DropdownMenuTrigger,
// } from "@/components/ui/dropdown-menu";

// export default function UserManagementPage() {
//   // Mock data - replace with actual API calls
//   const users = [
//     {
//       id: 1,
//       name: "John Doe",
//       email: "john@example.com",
//       role: "Customer",
//       status: "Active",
//       lastLogin: "2025-09-16",
//       company: "TechCorp",
//       orders: 15,
//       spent: "₹25,000",
//       createdAt: "2025-01-15",
//     },
//     {
//       id: 2,
//       name: "Jane Smith",
//       email: "jane@example.com",
//       role: "Vendor",
//       status: "Active",
//       lastLogin: "2025-09-15",
//       company: "InnovateInc",
//       orders: 0,
//       spent: "₹0",
//       createdAt: "2025-02-20",
//     },
//     {
//       id: 3,
//       name: "Robert Johnson",
//       email: "robert@enterprise.com",
//       role: "Admin",
//       status: "Active",
//       lastLogin: "2025-09-17",
//       company: "Enterprise Co",
//       orders: 42,
//       spent: "₹85,000",
//       createdAt: "2024-12-10",
//     },
//     {
//       id: 4,
//       name: "Sarah Williams",
//       email: "sarah@gifting.com",
//       role: "Customer",
//       status: "Inactive",
//       lastLogin: "2025-08-30",
//       company: "Gifting Solutions",
//       orders: 8,
//       spent: "₹12,000",
//       createdAt: "2025-03-05",
//     },
//     {
//       id: 5,
//       name: "Michael Chen",
//       email: "michael@tech.com",
//       role: "Vendor",
//       status: "Suspended",
//       lastLogin: "2025-09-01",
//       company: "Tech Gifts Inc",
//       orders: 0,
//       spent: "₹0",
//       createdAt: "2025-04-15",
//     },
//   ];

//   // Stats for the overview cards
//   const stats = [
//     {
//       title: "Total Users",
//       value: "2,547",
//       change: "+180",
//       changeLabel: "from last month",
//       trend: "up",
//     },
//     {
//       title: "Active Users",
//       value: "2,100",
//       change: "+150",
//       changeLabel: "from last month",
//       trend: "up",
//     },
//     {
//       title: "New Users",
//       value: "180",
//       change: "-20",
//       changeLabel: "from last month",
//       trend: "down",
//     },
//     {
//       title: "Conversion Rate",
//       value: "82%",
//       change: "+5%",
//       changeLabel: "from last month",
//       trend: "up",
//     },
//   ];
//   const GetInTouch = [
//     {
//       id: 0,
//       name: "Alice Brown",
//       status: "New",
//       priority: "High",
//       email: "example@gmail.com",
//       nummber: "+91 9500804572",
//       company: "Example Corp",
//       date: "2025-01-22",
//       desc: "I would like to know more about your corporate gifting solutions for our upcoming events.",
//     },
//     {
//       id: 1,
//       name: "Alice Brown",
//       status: "In Progress",
//       priority: "Medium",
//       email: "example@gmail.com",
//       nummber: "+91 9500804572",
//       company: "Example Corp",
//       date: "2025-01-22",
//       desc: "I would like to know more about your corporate gifting solutions for our upcoming events.",
//     },
//     {
//       id: 2,
//       name: "Alice Brown",
//       status: "Resolved",
//       priority: "Low",
//       email: "example@gmail.com",
//       nummber: "+91 9500804572",
//       company: "Example Corp",
//       date: "2025-01-22",
//       desc: "I would like to know more about your corporate gifting solutions for our upcoming events.",
//     },
//   ];

//   const [activeTab, setActiveTab] = useState("Users");
//    const [activeTab2, setActiveTab2] = useState("Catalogue Downloader");
//   return (
//     <AdminLayout>
//       <div className="p-6">
//         {/* Header with actions */}
//         <div className="flex justify-between items-center mb-6">
//           <div>
//             <h1 className="text-2xl font-bold text-gray-900">
//               User Management
//             </h1>
//             <p className="text-gray-500">Manage platform users and customer inquiries</p>
//           </div>
//           <div className="flex gap-3">
//             <Button variant="outline">
//               <Download className="h-4 w-4 mr-2" />
//               Download Excel
//             </Button>
//             <Dialog>
//               <DialogTrigger asChild>
//                 <Button>
//                   <UserPlus className="h-4 w-4 mr-2" />
//                   Add New User
//                 </Button>
//               </DialogTrigger>
//               <DialogContent layout="sections" className="sm:max-w-[425px]">
//                 <DialogHeader className="shrink-0 border-b pr-12 px-6 pt-6 pb-4">
//                   <DialogTitle>Add New User</DialogTitle>
//                   <DialogDescription>
//                     Create a new user account. Fill in all the required
//                     information.
//                   </DialogDescription>
//                 </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5">
//                 <div className="grid gap-4 py-4">
//                   <div className="grid grid-cols-4 items-center gap-4">
//                     <Input className="col-span-4" placeholder="Full Name" />
//                   </div>
//                   <div className="grid grid-cols-4 items-center gap-4">
//                     <Input
//                       className="col-span-4"
//                       type="email"
//                       placeholder="Email"
//                     />
//                   </div>
//                   <div className="grid grid-cols-4 items-center gap-4">
//                     <Select>
//                       <SelectTrigger className="col-span-4">
//                         <SelectValue placeholder="Select role" />
//                       </SelectTrigger>
//                       <SelectContent>
//                         <SelectItem value="admin">Admin</SelectItem>
//                         <SelectItem value="vendor">Vendor</SelectItem>
//                         <SelectItem value="customer">Customer</SelectItem>
//                       </SelectContent>
//                     </Select>
//                   </div>
//                   <div className="grid grid-cols-4 items-center gap-4">
//                     <Input className="col-span-4" placeholder="Company Name" />
//                   </div>
//                 </div>
//                 </div>
<DialogFooter className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-8 py-4 border-t bg-gray-50/70">
//                   <Button type="submit">Create User</Button>
//                 </DialogFooter>
//               </DialogContent>
//             </Dialog>
//           </div>
//         </div>
//         {/* Tab Headers */}
//         <div className="flex w-fit  border-b bg-brand-100 rounded-sm border-gray-200">
//           <button
//             onClick={() => setActiveTab("Users")}
//             className={`px-24 py-2 text-sm font-medium border-b-2 transition ${
//               activeTab === "Users"
//                 ? "text-white bg-brand-600 rounded-md"
//                 : "text-gray-600 border-transparent hover:text-brand-600 hover:border-brand-600"
//             }`}
//           >
//             Users
//           </button>

//           <button
//             onClick={() => setActiveTab("Inquiries")}
//             className={`px-24 py-2 text-sm font-medium border-b-2 transition ${
//               activeTab === "Inquiries"
//                 ? "text-white bg-brand-600 rounded-md"
//                 : "text-gray-600 border-transparent hover:text-brand-600 hover:border-brand-600"
//             }`}
//           >
//             Inquiries
//           </button>
//         </div>
//         {/* Stats Overview */}
//         {/* <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
//           {stats.map((stat, index) => (
//             <Card key={index}>
//               <CardContent className="p-6">
//                 <div className="flex flex-col">
//                   <p className="text-sm font-medium text-gray-500">{stat.title}</p>
//                   <div className="flex items-baseline mt-1">
//                     <p className="text-2xl font-semibold">{stat.value}</p>
//                     <p className={`ml-2 text-sm font-medium ${
//                       stat.trend === 'up' ? 'text-success-600' : 'text-brand-600'
//                     }`}>
//                       {stat.change}
//                     </p>
//                   </div>
//                   <div className="flex items-center mt-1">
//                     {stat.trend === 'up' ? (
//                       <ArrowUpRight className="h-4 w-4 text-success-600" />
//                     ) : (
//                       <ArrowDownRight className="h-4 w-4 text-brand-600" />
//                     )}
//                     <p className="text-xs text-gray-500 ml-1">{stat.changeLabel}</p>
//                   </div>
//                 </div>
//               </CardContent>
//             </Card>
//           ))}
//         </div> */}

//         {/* Search and Filters */}
//         <Card className="mb-6 mt-4 bg-brand-100">
//           {/* <CardHeader>
//             <div className="flex items-center justify-between">
//               <CardTitle>Users List</CardTitle>
//               <Button variant="outline" size="sm">
//                 <Filter className="h-4 w-4 mr-2" />
//                 Filters
//               </Button>
//             </div>
//           </CardHeader> */}
//           <CardContent className="px-4 py-2 ">
//             <div className="flex flex-wrap gap-4">
//               <div className="relative flex-1">
//                 <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
//                 <Input placeholder="Search users..." className="pl-8" />
//               </div>
//               {activeTab !== "Users" ? (
//                 <Select>
//                   <SelectTrigger className="w-[180px]">
//                     <SelectValue placeholder="Filter by role" />
//                   </SelectTrigger>
//                   <SelectContent>
//                     <SelectItem value="all">All Roles</SelectItem>
//                     <SelectItem value="admin">Admin</SelectItem>
//                     <SelectItem value="vendor">Vendor</SelectItem>
//                     <SelectItem value="customer">Customer</SelectItem>
//                   </SelectContent>
//                 </Select>
//               ) : null}
//               <Select>
//                 <SelectTrigger className="w-[180px]">
//                   <SelectValue placeholder="Filter by status" />
//                 </SelectTrigger>
//                 <SelectContent>
//                   <SelectItem value="all">All Status</SelectItem>
//                   <SelectItem value="active">Active</SelectItem>
//                   <SelectItem value="inactive">Inactive</SelectItem>
//                   <SelectItem value="suspended">Suspended</SelectItem>
//                 </SelectContent>
//               </Select>
//             </div>
//           </CardContent>
//         </Card>

//         <div>
//           {activeTab === "Users" && (
//             <>
//               {/* Users Table */}
//               <Card>
//                 <CardContent className="p-0">
//                   <Table>
//                     <TableHeader>
//                       <TableRow>
//                         <TableHead>User</TableHead>
//                         <TableHead>Role</TableHead>
//                         <TableHead>Company</TableHead>
//                         <TableHead>Status</TableHead>
//                         <TableHead>Orders</TableHead>
//                         <TableHead>Total Spent</TableHead>
//                         <TableHead>Created</TableHead>
//                         <TableHead className="text-right">Actions</TableHead>
//                       </TableRow>
//                     </TableHeader>
//                     <TableBody>
//                       {users.map((user) => (
//                         <TableRow key={user.id}>
//                           <TableCell>
//                             <div>
//                               <div className="font-medium">{user.name}</div>
//                               <div className="text-sm text-gray-500">
//                                 {user.email}
//                               </div>
//                             </div>
//                           </TableCell>
//                           <TableCell>
//                             <Badge variant="outline">{user.role}</Badge>
//                           </TableCell>
//                           <TableCell>{user.company}</TableCell>
//                           <TableCell>
//                             <Badge
//                               variant={
//                                 user.status === "Active"
//                                   ? "default"
//                                   : user.status === "Inactive"
//                                   ? "secondary"
//                                   : "destructive"
//                               }
//                               className={
//                                 user.status === "Active"
//                                   ? "bg-success-100 text-success-800"
//                                   : user.status === "Inactive"
//                                   ? "bg-gray-100 text-gray-800"
//                                   : "bg-brand-100 text-brand-700"
//                               }
//                             >
//                               {user.status}
//                             </Badge>
//                           </TableCell>
//                           <TableCell>{user.orders}</TableCell>
//                           <TableCell>{user.spent}</TableCell>
//                           <TableCell>{user.createdAt}</TableCell>
//                           <TableCell>
//                             <div className="flex justify-end">
//                               <DropdownMenu>
//                                 <DropdownMenuTrigger asChild>
//                                   <Button variant="ghost" size="icon">
//                                     <MoreHorizontal className="h-4 w-4" />
//                                   </Button>
//                                 </DropdownMenuTrigger>
//                                 <DropdownMenuContent align="end">
//                                   <DropdownMenuLabel>Actions</DropdownMenuLabel>
//                                   <DropdownMenuSeparator />
//                                   <DropdownMenuItem>
//                                     <Edit2 className="h-4 w-4 mr-2" />
//                                     Edit User
//                                   </DropdownMenuItem>
//                                   <DropdownMenuItem>
//                                     <Mail className="h-4 w-4 mr-2" />
//                                     Email User
//                                   </DropdownMenuItem>
//                                   <DropdownMenuSeparator />
//                                   {user.status === "Active" ? (
//                                     <DropdownMenuItem className="text-warning-600">
//                                       <Ban className="h-4 w-4 mr-2" />
//                                       Suspend User
//                                     </DropdownMenuItem>
//                                   ) : (
//                                     <DropdownMenuItem className="text-success-600">
//                                       <CheckCircle className="h-4 w-4 mr-2" />
//                                       Activate User
//                                     </DropdownMenuItem>
//                                   )}
//                                   <DropdownMenuItem className="text-brand-600">
//                                     <Trash2 className="h-4 w-4 mr-2" />
//                                     Delete User
//                                   </DropdownMenuItem>
//                                 </DropdownMenuContent>
//                               </DropdownMenu>
//                             </div>
//                           </TableCell>
//                         </TableRow>
//                       ))}
//                     </TableBody>
//                   </Table>
//                 </CardContent>
//               </Card>
//             </>
//           )}
//           {activeTab === "Inquiries" && (
//             <div className="bg-white py-3 px-5 shadow-md rounded-sm">
//               {/* Tab Headers */}
//               <div className="flex w-fit  border-b bg-brand-100 rounded-sm border-gray-200 mb-3">
//                 <button
//                   onClick={() => setActiveTab2("Catalogue Downloader ")}
//                   className={`px-24 py-2 text-sm font-medium border-b-2 transition ${
//                     activeTab2 === "Catalogue Downloader "
//                       ? "text-white bg-brand-600 rounded-md"
//                       : "text-gray-600 border-transparent hover:text-brand-600 hover:border-brand-600"
//                   }`}
//                 >
//                   Catalogue Downloader 
//                 </button>

//                 <button
//                   onClick={() => setActiveTab2("Get in Touch")}
//                   className={`px-24 py-2 text-sm font-medium border-b-2 transition ${
//                     activeTab2 === "Get in Touch"
//                       ? "text-white bg-brand-600 rounded-md"
//                       : "text-gray-600 border-transparent hover:text-brand-600 hover:border-brand-600"
//                   }`}
//                 >
//                  Get in Touch
//                 </button>
//               </div>
//               {GetInTouch?.length > 0
//                 ? GetInTouch.map((item, index) => (
//                     <div key={item.id || index} className="mb-3">
//                       <div className="border-gray-200 border rounded-sm p-3">
//                         <div className="flex justify-between">
//                           <div className="flex items-center gap-3">
//                             <p className="text-black font-medium text-lg">
//                               {item?.name}
//                             </p>
//                             <p
//                               className={`text-xs rounded-sm font-medium ${
//                                 item?.status === "New"
//                                   ? "bg-info-light text-info-dark py-1 px-2"
//                                   : item?.status === "In Progress"
//                                   ? "bg-orange-100 text-orange-800 py-1 px-2"
//                                   : item?.status === "Resolved"
//                                   ? "bg-success-light text-success py-1 px-2"
//                                   : null
//                               }`}
//                             >
//                               {item?.status}
//                             </p>
//                             <p
//                               className={`text-xs rounded-sm font-medium ${
//                                 item?.priority === "High"
//                                   ? "bg-brand-100 text-brand-700 py-1 px-2"
//                                   : item?.priority === "Medium"
//                                   ? "bg-warning-light text-warning-dark py-1 px-2"
//                                   : item?.priority === "Low"
//                                   ? "bg-success-light text-success py-1 px-2"
//                                   : null
//                               }`}
//                             >
//                               {item?.priority}
//                             </p>
//                           </div>
//                           <div>
//                             <p className="flex items-center gap-1 text-gray-900 text-sm border-gray-200 cursor-pointer border py-1 rounded-sm px-2">
//                               <Eye size={14} />
//                               View
//                             </p>
//                           </div>
//                         </div>
//                         <div className="flex gap-4 my-2">
//                           <p className="flex items-center gap-2 text-gray-600 text-sm">
//                             <Mail size={13} />
//                             <a
//                               href={`mailto:${item?.email}`}
//                               className="hover:text-brand-600 transition"
//                             >
//                               {item?.email}
//                             </a>
//                           </p>

//                           <p className="flex items-center gap-2 text-gray-600 text-sm">
//                             <Phone size={13} />
//                             <a
//                               href={`tel:${item?.nummber}`}
//                               className="hover:text-brand-600 transition"
//                             >
//                               {item?.nummber}
//                             </a>
//                           </p>
//                         </div>
//                         <div className="flex gap-4 my-2">
//                           <p className="flex items-center gap-2 text-gray-600 text-sm">
//                             <Building2 size={13} />
//                             {item?.company}
//                           </p>
//                         </div>
//                         <div className="flex gap-4 my-2">
//                           <p className="flex items-center gap-2 text-gray-600 text-sm">
//                             <Clock size={13} />
//                             {item?.date}
//                           </p>
//                         </div>
//                         <div className="flex gap-4 my-2">
//                           <p className="flex items-center gap-2 text-gray-600 text-sm pl-5">
//                             {item?.desc}
//                           </p>
//                         </div>
//                       </div>
//                     </div>
//                   ))
//                 : null}
//             </div>
//           )}
//         </div>
//       </div>
//     </AdminLayout>
//   );
// }
// pages/UserManagementPage.tsx
import React, { useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  Download,
  Eye,
  Trash2,
  Mail,
  Phone,
  Building2,
  Clock,
  X,
} from "lucide-react";
import axios from "axios";
import * as XLSX from "xlsx";
import SearchFilterBar from "@/components/admin/SearchFilterBar";
import TabGroup from "@/components/admin/TabGroup";
import Trash from "../../assets/images/trash.svg"
import { Textarea } from "@/components/ui/textarea";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/lib/store";
import {
  fetchUsersList,
  createSubAdminUser,
  updatePlatformUser,
  deletePlatformUser
} from "@/lib/features/userAdminSlice";
import { userAdminApi } from "@/api/userAdminApi";
import { cmsAdminApi } from "@/api/cmsAdminApi";
import { enquiryAdminApi } from "@/api/enquiryAdminApi";




export default function UserManagementPage() {
  const [activeTab, setActiveTab] = useState("users");
  const [activeInquiryTab, setActiveInquiryTab] = useState("catalogue");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [statusFilter, setStatusFilter] = useState("all");
  const [inquiryTypeFilter, setInquiryTypeFilter] = useState("all");
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedInquiry, setSelectedInquiry] = useState<any>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isInquiryViewOpen, setIsInquiryViewOpen] = useState(false);
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [inquiriesMeta, setInquiriesMeta] = useState<any>(null);

  const dispatch = useDispatch<AppDispatch>();
  const { users: rawUsers, usersMeta, } = useSelector((state: RootState) => state.userAdmin || { users: [], usersMeta: null });

  React.useEffect(() => {
    dispatch(fetchUsersList({ page, page_size: pageSize }));
  }, [dispatch, page]);

  // Map backend users to frontend format expected by UI
  const users = (Array.isArray(rawUsers) ? rawUsers : []).map(user => {
    const profile = user.admin_profile || user.employee_profile;
    const name = profile?.display_name || profile?.full_name || user.email;
    const company = user.company_name || (user.employee_profile?.vendor_id ? `Vendor #${user.employee_profile.vendor_id}` : "BigGift");
    const roles = user.roles?.map((r: any) => r.name).join(", ") || user.user_type;
    return {
      id: user.id,
      name,
      email: user.email,
      company,
      role: roles,
      status: user.status === 'ACTIVE' ? 'Active' : user.status === 'SUSPENDED' ? 'Suspended' : 'Pending',
      brandStores: 0,
      orders: 0,
      joinDate: user.created_at ? user.created_at.split('T')[0] : (profile?.created_at?.split('T')[0] || "N/A"),
      rawUser: user // Keep original for actions
    };
  });

  // Fetch Inquiries based on active tab
  React.useEffect(() => {
    if (activeTab !== "inquiries") return;

    const fetchInquiriesData = async () => {
      setInquiriesLoading(true);
      try {
        if (activeInquiryTab === "catalogue") {
          // Fetch from CMS Leads
          const params = {
            source: "catalogue_download",
            limit: pageSize,
            offset: (page - 1) * pageSize,
            status: inquiryStatusFilter !== "all" ? inquiryStatusFilter.toUpperCase() : undefined,
          };
          const res = await cmsAdminApi.getLeads(params);
          // Assuming res returns { items, total, page, pages }
          const mapped = (res.items || res.data || []).map((lead: any) => ({
            id: lead.id,
            name: lead.name,
            status: lead.status === 'NEW' ? 'New' : lead.status === 'CONTACTED' ? 'In Progress' : 'Resolved',
            priority: lead.lead_score > 80 ? 'High' : lead.lead_score > 40 ? 'Medium' : 'Low',
            email: lead.email,
            number: lead.phone,
            company: lead.company || "N/A",
            date: lead.created_at ? lead.created_at.split('T')[0] : "N/A",
            desc: lead.message || "No message provided.",
            type: "catalogue",
            raw: lead,
          }));
          setInquiries(mapped);
          setInquiriesMeta({
            total_pages: res.pages || Math.ceil((res.total || 0) / pageSize) || 1
          });
        } else if (activeInquiryTab === "getintouch") {
          // Fetch from Enquiries API
          const params = {
            limit: pageSize,
            offset: (page - 1) * pageSize,
            status: inquiryStatusFilter !== "all" ? (inquiryStatusFilter === "inprogress" ? "IN_PROGRESS" : inquiryStatusFilter.toUpperCase() as any) : undefined,
          };
          const res = await enquiryAdminApi.listEnquiries(params);
          // Assuming res returns an array directly or { items }
          const data = Array.isArray(res) ? res : (res as any).items || (res as any).data || [];
          const mapped = data.map((enq: any) => ({
            id: enq.id,
            name: enq.full_name,
            status: enq.status === 'NEW' ? 'New' : enq.status === 'IN_PROGRESS' ? 'In Progress' : 'Resolved',
            priority: enq.priority === 'HIGH' ? 'High' : enq.priority === 'MEDIUM' ? 'Medium' : 'Low',
            email: enq.email,
            number: enq.phone_number || "N/A",
            company: enq.company_name || "N/A",
            date: enq.created_at ? enq.created_at.split('T')[0] : "N/A",
            desc: enq.subject || "No message provided.",
            type: "getintouch",
            raw: enq,
          }));
          setInquiries(mapped);
          setInquiriesMeta({
            // If the API returns pagination meta, use it. Otherwise guess based on data length.
            total_pages: (res as any).pages || Math.ceil(((res as any).total || data.length) / pageSize) || 1
          });
        }
      } catch (error) {
        console.error("Failed to fetch inquiries", error);
        setInquiries([]);
      } finally {
        setInquiriesLoading(false);
      }
    };

    fetchInquiriesData();
  }, [activeTab, activeInquiryTab, page, inquiryStatusFilter, inquiryTypeFilter]);

  // Combine functionality for filtering is now mostly server-side
  const filteredInquiries = inquiries;

  // Filter users
  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.company.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      user.status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  // Download Excel functionality
  const handleDownloadExcel = async () => {
    try {
      const blob = await userAdminApi.exportEmployees();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'users_export.csv');
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    } catch (error) {
      console.error("Failed to download excel", error);
    }
  };

  // View user details
  const handleViewUser = async (user: any) => {
    setSelectedUser(user);
    setIsViewDialogOpen(true);
  };

  // Delete user
  const handleDeleteUser = async () => {
    try {
      if (selectedUser?.id) {
        await dispatch(deletePlatformUser(selectedUser.id)).unwrap();
        setIsDeleteDialogOpen(false);
        setSelectedUser(null);
        alert("User deleted successfully");
        dispatch(fetchUsersList({ page: 1, page_size: 100 }));
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      alert("Failed to delete user: " + error);
    }
  };

  const openDeleteDialog = (user: any) => {
    setSelectedUser(user);
    setIsDeleteDialogOpen(true);
  };

  // View inquiry details
  const handleViewInquiry = (inquiry) => {
    setSelectedInquiry(inquiry);
    setIsInquiryViewOpen(true);
  };

  // Get status badge colors
  const getStatusBadgeColor = (status) => {
    switch (status) {
      case "New":
        return "bg-info-light text-info-dark";
      case "In Progress":
        return "bg-orange-100 text-orange-800";
      case "Resolved":
        return "bg-success-light text-success";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Get priority badge colors
  const getPriorityBadgeColor = (priority) => {
    switch (priority) {
      case "High":
        return "bg-brand-100 text-brand-700";
      case "Medium":
        return "bg-warning-light text-warning-dark";
      case "Low":
        return "bg-success-light text-success";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Reset search when switching tabs
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchQuery("");
    setStatusFilter("all");
    setInquiryTypeFilter("all");
    setInquiryStatusFilter("all");
  };

  return (
    <AdminLayout>
      <div className="p-6">
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">
              User Management
            </h1>
            <p className="text-gray-500 text-sm">
              Manage platform users and customer inquiries
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadExcel}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download Excel
          </Button>
        </div>

        {/* Main Tabs */}
        <TabGroup
          tabs={[
            { id: 'users', label: 'Users' },
            { id: 'inquiries', label: 'Inquiries', count: 1 },
          ]}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          className="mb-6"
        />

        {/* Content Based on Active Tab */}
        {activeTab === "users" ? (
          <>

            <SearchFilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchPlaceholder="Search Users"
              filters={[
                {
                  value: statusFilter,
                  onChange: setStatusFilter,
                  placeholder: 'All Status',
                  options: [
                    { value: 'all', label: 'All Status' },
                    { value: 'active', label: 'Active' },
                    { value: 'pending', label: 'Pending' },
                    { value: 'inactive', label: 'Inactive' },
                  ],
                },
              ]}
              className="mb-6"
            />

            {/* Users Count - White Background */}
            <Card className="mb-4 shadow-none border-none bg-white">
              <CardContent className="p-3">
                <p className="text-sm font-semibold text-gray-900">
                  Users ({filteredUsers.length})
                </p>
              </CardContent>
            </Card>

            {/* Users Table */}
            <Card className="shadow-sm border border-gray-200">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-white border-b">
                        <TableHead className="font-semibold text-gray-900 text-sm">
                          User
                        </TableHead>
                        <TableHead className="font-semibold text-gray-900 text-sm">
                          Company
                        </TableHead>
                        <TableHead className="font-semibold text-gray-900 text-sm">
                          Role
                        </TableHead>
                        <TableHead className="font-semibold text-gray-900 text-sm">
                          Status
                        </TableHead>
                        <TableHead className="font-semibold text-gray-900 text-sm">
                          Brand Stores
                        </TableHead>
                        <TableHead className="font-semibold text-gray-900 text-sm">
                          Join Date
                        </TableHead>
                        <TableHead className="font-semibold text-gray-900 text-sm text-right">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredUsers.length > 0 ? (
                        filteredUsers.map((user) => (
                          <TableRow key={user.id} className="hover:bg-gray-50">
                            <TableCell>
                              <div>
                                <div className="font-semibold text-gray-900 text-sm">
                                  {user.name}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {user.email}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm text-gray-700">
                              {user.company}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="secondary"
                                className="bg-gray-100 text-gray-700 font-normal text-xs hover:bg-gray-100"
                              >
                                {user.role}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={
                                  user.status === "Active"
                                    ? "bg-success-100 text-success-700 font-medium text-xs hover:bg-success-100"
                                    : "bg-warning-100 text-warning-700 font-medium text-xs hover:bg-warning-100"
                                }
                              >
                                {user.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-gray-700">
                              <div>
                                <div className="font-semibold">
                                  {user.brandStores}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {user.orders} orders
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm text-gray-600">
                              {user.joinDate}
                            </TableCell>
                            <TableCell>
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleViewUser(user)}
                                  className="h-8 w-8 text-brand-600 hover:text-brand-700 hover:bg-brand-50"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => openDeleteDialog(user)}
                                  className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={7}
                            className="text-center py-8 text-gray-500"
                          >
                            No users found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                {/* Pagination Controls */}
                {usersMeta && usersMeta.total_pages > 1 && (
                  <div className="mt-4 flex justify-center">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            href="#"
                            onClick={(e) => { e.preventDefault(); if (page > 1) setPage(page - 1); }}
                            className={page === 1 ? "pointer-events-none opacity-50" : ""}
                          />
                        </PaginationItem>
                        {[...Array(usersMeta.total_pages)].map((_, i) => (
                          <PaginationItem key={i}>
                            <PaginationLink
                              href="#"
                              isActive={page === i + 1}
                              onClick={(e) => { e.preventDefault(); setPage(i + 1); }}
                            >
                              {i + 1}
                            </PaginationLink>
                          </PaginationItem>
                        ))}
                        <PaginationItem>
                          <PaginationNext
                            href="#"
                            onClick={(e) => { e.preventDefault(); if (page < usersMeta.total_pages) setPage(page + 1); }}
                            className={page === usersMeta.total_pages ? "pointer-events-none opacity-50" : ""}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <>

            <SearchFilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchPlaceholder="Search Inquiries"
              filters={[
                {
                  value: inquiryTypeFilter,
                  onChange: setInquiryTypeFilter,
                  placeholder: 'All Inquiries',
                  options: [
                    { value: 'all', label: 'All Inquiries' },
                    { value: 'catalogue', label: 'Catalogue Downloader' },
                    { value: 'getintouch', label: 'Get in Touch' },
                  ],
                },
                {
                  value: inquiryStatusFilter,
                  onChange: setInquiryStatusFilter,
                  placeholder: 'All Status',
                  options: [
                    { value: 'all', label: 'All Status' },
                    { value: 'new', label: 'New' },
                    { value: 'inprogress', label: 'In Progress' },
                    { value: 'resolved', label: 'Resolved' },
                  ],
                },
              ]}
              className="mb-6"
            />
            <TabGroup
              tabs={[
                { id: 'catalogue', label: 'Catalogue Downloader' },
                { id: 'getintouch', label: 'Get in Touch ', count: 1 },
              ]}
              activeTab={activeInquiryTab}
              onTabChange={setActiveInquiryTab}
              className="mb-6"
            />

            {/* Inquiries List */}
            <div className="space-y-4">
              {inquiriesLoading ? (
                <Card className="shadow-sm border border-gray-200">
                  <CardContent className="p-8 text-center text-gray-500">
                    Loading inquiries...
                  </CardContent>
                </Card>
              ) : filteredInquiries.length > 0 ? (
                filteredInquiries.map((inquiry) => (
                  <Card
                    key={inquiry.id}
                    className="shadow-sm border border-gray-200 hover:shadow-md transition-shadow"
                  >
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <h3 className="text-base font-semibold text-gray-900">
                            {inquiry.name}
                          </h3>
                          <Badge
                            className={`text-xs font-semibold px-2 py-0.5 ${getStatusBadgeColor(
                              inquiry.status
                            )}`}
                          >
                            {inquiry.status}
                          </Badge>
                          <Badge
                            className={`text-xs font-semibold px-2 py-0.5 ${getPriorityBadgeColor(
                              inquiry.priority
                            )}`}
                          >
                            {inquiry.priority}
                          </Badge>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewInquiry(inquiry)}
                          className="flex items-center gap-1.5 h-8 text-sm border-gray-300"
                        >
                          <Eye size={14} />
                          View
                        </Button>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Mail size={14} className="text-gray-400" />
                          <a
                            href={`mailto:${inquiry.email}`}
                            className="hover:text-brand-600 transition-colors"
                          >
                            {inquiry.email}
                          </a>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Phone size={14} className="text-gray-400" />
                          <a
                            href={`tel:${inquiry.number}`}
                            className="hover:text-brand-600 transition-colors"
                          >
                            {inquiry.number}
                          </a>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Building2 size={14} className="text-gray-400" />
                          <span>{inquiry.company}</span>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Clock size={14} className="text-gray-400" />
                          <span>{inquiry.date}</span>
                        </div>

                        <div className="mt-3 pt-3 border-t border-gray-100">
                          <p className="text-sm text-gray-700 leading-relaxed">
                            {inquiry.desc}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card className="shadow-sm border border-gray-200">
                  <CardContent className="p-8 text-center text-gray-500">
                    No inquiries found
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Pagination Controls for Inquiries */}
            {inquiriesMeta && inquiriesMeta.total_pages > 1 && (
              <div className="mt-4 flex justify-center">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        onClick={(e) => { e.preventDefault(); if (page > 1) setPage(page - 1); }}
                        className={page === 1 ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>
                    {[...Array(inquiriesMeta.total_pages)].map((_, i) => (
                      <PaginationItem key={i}>
                        <PaginationLink
                          href="#"
                          isActive={page === i + 1}
                          onClick={(e) => { e.preventDefault(); setPage(i + 1); }}
                        >
                          {i + 1}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(e) => { e.preventDefault(); if (page < inquiriesMeta.total_pages) setPage(page + 1); }}
                        className={page === inquiriesMeta.total_pages ? "pointer-events-none opacity-50" : ""}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </>
        )}

        {/* View User Dialog */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent layout="sections" className="max-w-[900px] p-0">
            {/* Header */}
            <div className="px-8 py-6 border-b shrink-0 pr-12">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">User Details</h2>
                  <p className="text-base text-gray-600 mt-1">
                    Complete information about the user and their activity on the platform.
                  </p>
                </div>

              </div>
            </div><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

            {selectedUser && (
              <div className="px-8 py-6">
                {/* Two Column Layout */}
                <div className="grid grid-cols-2 gap-x-16 gap-y-6 mb-8">
                  {/* Personal Information */}
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-6">
                      Personal Information
                    </h3>

                    <div className="space-y-5">
                      <div>
                        <span className="text-base font-semibold text-gray-900">Name: </span>
                        <span className="text-base text-gray-700">{selectedUser.name}</span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Email: </span>
                        <span className="text-base text-gray-700">{selectedUser.email}</span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Phone: </span>
                        <span className="text-base text-gray-700">
                          {selectedUser.phone || '+91 9876543210'}
                        </span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Role: </span>
                        <span className="text-base text-gray-700">{selectedUser.role}</span>
                      </div>
                    </div>
                  </div>

                  {/* Account Information */}
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-6">
                      Account Information
                    </h3>

                    <div className="space-y-5">
                      <div>
                        <span className="text-base font-semibold text-gray-900">Company: </span>
                        <span className="text-base text-gray-700">
                          {selectedUser.company || 'TechCorp Solutions'}
                        </span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Status: </span>
                        <Badge
                          className={`${selectedUser.status === 'Active'
                            ? 'bg-success-100 text-success-700 border-0'
                            : 'bg-warning-100 text-warning-700 border-0'
                            } font-medium px-3 py-1 ml-2`}
                        >
                          {selectedUser.status}
                        </Badge>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Join Date: </span>
                        <span className="text-base text-gray-700">
                          {selectedUser.joinDate || '2024-01-15'}
                        </span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Last Activity: </span>
                        <span className="text-base text-gray-700">
                          {selectedUser.lastActivity || '2025-01-22'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Platform Activity */}
                <div className="mt-8 pt-6 border-t">
                  <h3 className="text-xl font-bold text-gray-900 mb-6">
                    Platform Activity
                  </h3>

                  <div className="grid grid-cols-2 gap-6">
                    {/* Brand Stores Card */}
                    <div className="bg-blue-50 rounded-2xl p-8 text-center">
                      <p className="text-base text-gray-600 font-medium mb-3">
                        Brand Stores
                      </p>
                      <p className="text-5xl font-bold text-blue-600">
                        {selectedUser.brandStores || 2}
                      </p>
                    </div>

                    {/* Total Orders Card */}
                    <div className="bg-blue-50 rounded-2xl p-8 text-center">
                      <p className="text-base text-gray-600 font-medium mb-3">
                        Total Orders
                      </p>
                      <p className="text-5xl font-bold text-success-600">
                        {selectedUser.orders || 145}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div></DialogContent>
        </Dialog>



        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent layout="sections" className="max-w-[700px] p-0">
            {/* Header */}
            <div className="px-8 py-6 border-b shrink-0 pr-12">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Confirm Delete?</h2>
                  <p className="text-base text-destructive mt-2 font-medium">
                    Delete this item? This action is permanent and can't be undone.
                  </p>
                </div>

              </div>
            </div><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

            {/* Content - Trash Icon */}
            <div className="px-8 py-12 flex justify-center">
              <div className="w-64 h-64 relative flex items-center justify-center">
                <img src={Trash} className="w-60 h-60" alt="Trash" />
              </div>
            </div>

            {/* Footer Buttons */}
            </div>
<div className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-8 py-4 border-t bg-gray-50/70">
              <div className="grid grid-cols-2 gap-4">
                <Button
                  onClick={handleDeleteUser}
                  className="w-full bg-destructive hover:bg-destructive/90 text-white h-14 text-base font-semibold"
                >
                  Delete
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsDeleteDialogOpen(false)}
                  className="w-full h-14 text-base font-semibold text-destructive border-destructive hover:bg-destructive/10"
                >
                  Back
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>


        {/* View Inquiry Dialog */}
        <Dialog open={isInquiryViewOpen} onOpenChange={setIsInquiryViewOpen}>
          <DialogContent layout="sections" className="max-w-[800px] p-0">
            {/* Header */}
            <div className="px-8 py-6 border-b sticky top-0 bg-white z-10 shrink-0 pr-12">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    Inquiry Details & Response
                  </h2>
                  <p className="text-base text-gray-600 mt-1">
                    View complete inquiry details and send email response.
                  </p>
                </div>

              </div>
            </div><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

            {selectedInquiry && (
              <div className="px-8 py-6">
                {/* Two Column Layout */}
                <div className="grid grid-cols-2 gap-x-16 gap-y-5 mb-8">
                  {/* Customer Information */}
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-5">
                      Customer Information
                    </h3>

                    <div className="space-y-4">
                      <div>
                        <span className="text-base font-semibold text-gray-900">Name: </span>
                        <span className="text-base text-gray-700">
                          {selectedInquiry.name}
                        </span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Email: </span>
                        <span className="text-base text-gray-700">
                          {selectedInquiry.email}
                        </span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Phone: </span>
                        <span className="text-base text-gray-700">
                          {selectedInquiry.number}
                        </span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Company: </span>
                        <span className="text-base text-gray-700">
                          {selectedInquiry.company}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Inquiry Details */}
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-5">
                      Inquiry Details
                    </h3>

                    <div className="space-y-4">
                      <div>
                        <span className="text-base font-semibold text-gray-900">ID: </span>
                        <span className="text-base text-gray-700">
                          {selectedInquiry.id || 'INQ001'}
                        </span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Category: </span>
                        <span className="text-base text-gray-700">
                          {selectedInquiry.category || 'General'}
                        </span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Priority: </span>
                        <span className="text-base text-gray-700">
                          {selectedInquiry.priority}
                        </span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Status: </span>
                        <span className="text-base text-gray-700">
                          {selectedInquiry.status}
                        </span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Submitted: </span>
                        <span className="text-base text-gray-700">
                          {selectedInquiry.date}
                        </span>
                      </div>

                      <div>
                        <span className="text-base font-semibold text-gray-900">Assigned To: </span>
                        <span className="text-base text-gray-700">
                          {selectedInquiry.assignedTo || 'Unassigned'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Subject Section */}
                <div className="mb-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Subject</h3>
                  <p className="text-base text-gray-700">
                    {selectedInquiry.subject || 'Corporate Gifting Solutions Inquiry'}
                  </p>
                </div>

                {/* Message Section */}
                <div className="mb-8">
                  <h3 className="text-xl font-bold text-gray-900 mb-3">Message</h3>
                  <p className="text-base text-gray-700 leading-relaxed">
                    {selectedInquiry.desc}
                  </p>
                </div>

                {/* Send Email Response Section */}
                <div className="border-t pt-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-6">
                    Send Email Response
                  </h3>

                  {/* Email Subject */}
                  <div className="mb-4">
                    <label className="text-base font-semibold text-gray-900 block mb-2">
                      Email Subject
                    </label>
                    <Input
                      defaultValue={`Re: ${selectedInquiry.subject || 'Corporate Gifting Solutions Inquiry'}`}
                      className="bg-surface border-gray-200 h-12 text-base"
                    />
                  </div>

                  {/* Email Message */}
                  <div className="mb-6">
                    <label className="text-base font-semibold text-gray-900 block mb-2">
                      Email Message
                    </label>
                    <Textarea
                      placeholder="Type your response message here..."
                      className="bg-surface border-gray-200 min-h-[120px] text-base resize-none"
                    />
                  </div>

                  {/* Update Status and Assign To */}
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="text-base font-semibold text-gray-900 block mb-2">
                        Update Status
                      </label>
                      <Select defaultValue="pending">
                        <SelectTrigger
                          className="bg-surface border-gray-200 h-12"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="new">New</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-base font-semibold text-gray-900 block mb-2">
                        Assign To
                      </label>
                      <Select defaultValue="unassigned">
                        <SelectTrigger
                          className="bg-surface border-gray-200 h-12"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                          <SelectItem value="admin1">Admin 1</SelectItem>
                          <SelectItem value="admin2">Admin 2</SelectItem>
                          <SelectItem value="support">Support Team</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-2 gap-4">
                    <Button
                      className="w-full bg-brand-600 hover:bg-brand-700 text-white h-14 text-base font-semibold"
                    >
                      Send Email Response
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full h-14 text-base font-semibold text-brand-600 border-2 border-brand-600 hover:bg-brand-50"
                    >
                      Mark Resolved
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div></DialogContent>
        </Dialog>

        {/* <Dialog open={isInquiryViewOpen} onOpenChange={setIsInquiryViewOpen}>
          <DialogContent layout="sections" className="sm:max-w-[500px]">
            <DialogHeader className="shrink-0 border-b pr-12 px-6 pt-6 pb-4">
              <DialogTitle>Inquiry Details</DialogTitle>
              <DialogDescription>
                Complete information about the inquiry
              </DialogDescription>
            </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5">
            {selectedInquiry && (
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-3 items-center gap-4">
                  <span className="font-semibold text-gray-700">Name:</span>
                  <span className="col-span-2 text-gray-900">
                    {selectedInquiry.name}
                  </span>
                </div>
                <div className="grid grid-cols-3 items-center gap-4">
                  <span className="font-semibold text-gray-700">Email:</span>
                  <span className="col-span-2 text-gray-900">
                    {selectedInquiry.email}
                  </span>
                </div>
                <div className="grid grid-cols-3 items-center gap-4">
                  <span className="font-semibold text-gray-700">Phone:</span>
                  <span className="col-span-2 text-gray-900">
                    {selectedInquiry.number}
                  </span>
                </div>
                <div className="grid grid-cols-3 items-center gap-4">
                  <span className="font-semibold text-gray-700">Company:</span>
                  <span className="col-span-2 text-gray-900">
                    {selectedInquiry.company}
                  </span>
                </div>
                <div className="grid grid-cols-3 items-center gap-4">
                  <span className="font-semibold text-gray-700">Status:</span>
                  <Badge
                    className={`w-fit ${getStatusBadgeColor(
                      selectedInquiry.status
                    )}`}
                  >
                    {selectedInquiry.status}
                  </Badge>
                </div>
                <div className="grid grid-cols-3 items-center gap-4">
                  <span className="font-semibold text-gray-700">Priority:</span>
                  <Badge
                    className={`w-fit ${getPriorityBadgeColor(
                      selectedInquiry.priority
                    )}`}
                  >
                    {selectedInquiry.priority}
                  </Badge>
                </div>
                <div className="grid grid-cols-3 items-center gap-4">
                  <span className="font-semibold text-gray-700">Date:</span>
                  <span className="col-span-2 text-gray-900">
                    {selectedInquiry.date}
                  </span>
                </div>
                <div className="col-span-3">
                  <span className="font-semibold text-gray-700 block mb-2">
                    Message:
                  </span>
                  <p className="text-gray-900 text-sm leading-relaxed">
                    {selectedInquiry.desc}
                  </p>
                </div>
              </div>
            )}
            </div>
<DialogFooter className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-8 py-4 border-t bg-gray-50/70">
              <Button
                variant="outline"
                onClick={() => setIsInquiryViewOpen(false)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog> */}
      </div>
    </AdminLayout>
  );
}
