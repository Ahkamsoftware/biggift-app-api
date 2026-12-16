
import { confirmAction } from "@/lib/notify";
import { apiErrorMessage } from "@/lib/apiError";
import React, { useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from '@/components/ui/badge';
import { Search, Eye, Edit, Trash2, Mail, Phone, Users, Calendar, Upload, X, ExternalLink } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import SearchFilterBar from '@/components/admin/SearchFilterBar';
import TabGroup from "@/components/admin/TabGroup";
import { ClientDetailsModal } from '@/components/admin/ClientDetailsModal';
import { RequestDetailsModal } from '@/components/admin/RequestDetailsModal';
import { useNavigate } from 'react-router-dom';
import vendorAdminApi from '@/api/vendorAdminApi';
import { useToast } from '@/hooks/use-toast';
interface Client {
  id: string;
  company: string;
  clientId: string;
  contact: string;
  email: string;
  phone: string;
  employeeCount: number;
  maxEmployees: number;
  voucherUsage: number;
  voucherTotal: number;
  orders: number;
  date: string;
  message: string;
  status: string;
}

const BrandStoresPage: React.FC = () => {
  // const [activeTab, setActiveTab] = React.useState<'requests' | 'active'>('requests');
  const [activeTab, setActiveTab] = useState("requests");
  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [isAddClientDialogOpen, setIsAddClientDialogOpen] = React.useState(false);
  const [logoFile, setLogoFile] = React.useState<File | null>(null);
  const [isClientDetailsOpen, setIsClientDetailsOpen] = React.useState(false);
  const [selectedClient, setSelectedClient] = React.useState<Client | null>(null);
  const [isRequestDetailsOpen, setIsRequestDetailsOpen] = React.useState(false);
  const [selectedRequest, setSelectedRequest] = React.useState<Client | null>(null);

  const [isApprovalDialogOpen, setIsApprovalDialogOpen] = React.useState(false);
  const [requestToApprove, setRequestToApprove] = React.useState<Client | null>(null);
  const [approvalLogoFile, setApprovalLogoFile] = React.useState<File | null>(null);

  // NEW: Add edit mode state
  const [isEditMode, setIsEditMode] = React.useState(false);
  const [newClient, setNewClient] = React.useState({
    companyName: '',
    adminEmail: '',
    industry: '',
    employeeCount: '',
    contactPerson: '',
    mobileNumber: '',
    address: '',
    message: '',
  });
  const handleEditClient = (client: Client) => {
    setIsEditMode(true);
    setSelectedClient(client);
    setNewClient({
      companyName: client.company,
      adminEmail: client.email,
      industry: '',
      employeeCount: client.employeeCount.toString(),
      contactPerson: client.contact,
      mobileNumber: client.phone,
      address: '',
      message: client.message,
    });
    setClientErrors({});
    setIsAddClientDialogOpen(true);
    // the list only carries a summary: load the full record so saving doesn't blank Industry/Address
    vendorAdminApi
      .getVendor(Number(client.id))
      .then((v) =>
        setNewClient((prev) => ({
          ...prev,
          companyName: v.company_name ?? prev.companyName,
          adminEmail: v.contact_email ?? prev.adminEmail,
          industry: v.industry ?? "",
          employeeCount: v.number_of_employees != null ? String(v.number_of_employees) : prev.employeeCount,
          contactPerson: v.contact_name ?? prev.contactPerson,
          mobileNumber: v.contact_phone ?? prev.mobileNumber,
          address: v.business_address ?? "",
          message: v.application_message ?? prev.message,
        })),
      )
      .catch((err) => console.error("Failed to load client details:", err));
  };

  // NEW: Handle add new client
  const handleAddNewClient = () => {
    setClientErrors({});
    setIsEditMode(false);
    setSelectedClient(null);
    setNewClient({
      companyName: '',
      adminEmail: '',
      industry: '',
      employeeCount: '',
      contactPerson: '',
      mobileNumber: '',
      address: '',
      message: '',
    });
    setIsAddClientDialogOpen(true);
  };
  const navigate = useNavigate();

  const handleViewEmployees = (clientId: string) => {
    navigate(`/admin/brand-stores/${clientId}/employees`);
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setLogoFile(e.target.files[0]);
    }
  };

  const { toast } = useToast();
  const [allRequests, setAllRequests] = React.useState<Client[]>([]);
  const [allClients, setAllClients] = React.useState<Client[]>([]);
  const [metaCounts, setMetaCounts] = React.useState({ pending: 0, active: 0 });

  const fetchData = async () => {
    try {
      const meta = await vendorAdminApi.getBrandStoreMeta();
      setMetaCounts({ pending: meta.pending_count, active: meta.active_count });

      if (activeTab === 'requests') {
        const res = await vendorAdminApi.listBrandStores({ tab: 'pending' });
        const items = res.items.map((v: any) => ({
          id: String(v.id),
          company: v.company_name,
          clientId: `ID: BS${String(v.id).padStart(3, '0')}`,
          contact: v.contact?.name || 'N/A',
          email: v.contact?.email || 'N/A',
          phone: v.contact?.phone || 'N/A',
          employeeCount: Number(v.employees || 0),
          maxEmployees: 500,
          voucherUsage: 0,
          voucherTotal: 0,
          orders: 0,
          date: new Date(v.requested_at).toLocaleDateString(),
          message: v.message || '',
          status: v.status,
        }));
        setAllRequests(items);
      } else {
        const res = await vendorAdminApi.listBrandStores({ tab: 'active' });
        const items = res.items.map((v: any) => ({
          // API ids look like "V-12": keep the number for API calls
          id: String(v.id).replace(/\D/g, ''),
          company: v.company_name,
          clientId: `ID: BS${String(v.id).replace(/\D/g, '').padStart(3, '0')}`,
          contact: v.contact?.name || 'N/A',
          email: v.contact?.email || 'N/A',
          phone: v.contact?.phone || 'N/A',
          employeeCount: Number(v.metrics?.employees || 0),
          maxEmployees: 500,
          voucherUsage: Number(v.metrics?.voucher_usage?.used || 0),
          voucherTotal: Number(v.metrics?.voucher_usage?.total || 100000), // Default 1L
          orders: v.metrics?.orders || 0,
          date: new Date().toLocaleDateString(),
          message: '',
          status: v.status,
        }));
        setAllClients(items);
      }
    } catch (error) {
      console.error("Failed to load brand stores:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load data" });
    }
  };

  React.useEffect(() => {
    fetchData();
  }, [activeTab]);

  const [clientErrors, setClientErrors] = React.useState<Record<string, string>>({});
  const validateClient = () => {
    const e: Record<string, string> = {};
    if (!newClient.companyName.trim()) e.companyName = "Enter the company name.";
    if (!isEditMode) {
      if (!newClient.adminEmail.trim()) e.adminEmail = "Enter the company admin's email.";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newClient.adminEmail.trim())) e.adminEmail = "Enter a valid email address.";
    }
    if (!newClient.industry.trim()) e.industry = "Enter the industry.";
    if (!newClient.contactPerson.trim()) e.contactPerson = "Enter a contact person.";
    const digits = newClient.mobileNumber.replace(/\D/g, "");
    if (!digits) e.mobileNumber = "Enter a mobile number.";
    else if (digits.length < 10 || digits.length > 13) e.mobileNumber = "Enter a valid mobile number (10 digits).";
    if (newClient.employeeCount && Number(newClient.employeeCount) < 0) e.employeeCount = "Employee count can't be negative.";
    setClientErrors(e);
    return Object.keys(e).length === 0;
  };
  const fieldError = (k: string) =>
    clientErrors[k] ? <p className="text-xs text-destructive">{clientErrors[k]}</p> : null;
  const clearError = (k: string) => clientErrors[k] && setClientErrors((e) => ({ ...e, [k]: "" }));

  const handleSaveClient = async () => {
    if (!validateClient()) return;
    try {
      let savedVendorId: number;
      if (isEditMode && selectedClient) {
        const updated = await vendorAdminApi.updateVendor(Number(selectedClient.id), {
          company_name: newClient.companyName,
          contact_name: newClient.contactPerson,
          contact_phone: newClient.mobileNumber,
          industry: newClient.industry,
          number_of_employees: newClient.employeeCount,
          application_message: newClient.message,
          business_address: newClient.address,
        });
        savedVendorId = updated.id;
        toast({ title: "Success", description: "Client updated successfully" });
      } else {
        const created = await vendorAdminApi.createVendor({
          company_name: newClient.companyName,
          slug: newClient.companyName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
          contact_email: newClient.adminEmail,
          contact_name: newClient.contactPerson,
          contact_phone: newClient.mobileNumber,
          industry: newClient.industry,
          number_of_employees: newClient.employeeCount,
          application_message: newClient.message,
          business_address: newClient.address,
        });
        savedVendorId = created.id;
        toast({ title: "Success", description: "Client created successfully" });
      }

      if (logoFile && savedVendorId) {
        await vendorAdminApi.uploadVendorLogo(savedVendorId, logoFile);
      }

      setIsAddClientDialogOpen(false);
      setIsEditMode(false);
      setSelectedClient(null);
      setLogoFile(null);
      fetchData();
    } catch (error) {
      const errorMsg = apiErrorMessage(error, "Failed to save client");
      toast({ variant: "destructive", title: "Error", description: errorMsg });
    }
  };

  const handleCloseDialog = () => {
    setIsAddClientDialogOpen(false);
    setIsEditMode(false);
    setSelectedClient(null);
    setLogoFile(null);
  };

  const handleViewRequest = (request: Client) => {
    setSelectedRequest(request);
    setIsRequestDetailsOpen(true);
  };

  const handleOpenApprovalDialog = (request: Client) => {
    setRequestToApprove(request);
    setIsApprovalDialogOpen(true);
    setApprovalLogoFile(null);
  };

  const confirmApproval = async () => {
    if (!requestToApprove) return;
    try {
      if (approvalLogoFile) {
        await vendorAdminApi.uploadVendorLogo(Number(requestToApprove.id), approvalLogoFile);
      }
      await vendorAdminApi.approveVendor(Number(requestToApprove.id), {
        admin_email: requestToApprove.email,
        send_notification: true
      });
      toast({ title: "Success", description: "Request approved" });
      fetchData();
      setIsApprovalDialogOpen(false);
      setRequestToApprove(null);
      setApprovalLogoFile(null);
      setIsRequestDetailsOpen(false);
    } catch (error) {
      const errorMsg = apiErrorMessage(error, "Failed to approve");
      toast({ variant: "destructive", title: "Error", description: errorMsg });
    }
  };

  const handleRejectRequest = async (id: string) => {
    try {
      await vendorAdminApi.rejectVendor(Number(id), { reason: "Rejected by admin", send_notification: true });
      toast({ title: "Success", description: "Request rejected" });
      fetchData();
      setIsRequestDetailsOpen(false);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: apiErrorMessage(error, "Failed to reject") });
    }
  };

  const handleDeleteClient = async (id: string) => {
    if (await confirmAction({ description: "Are you sure you want to delete this brand store?", confirmLabel: "Delete", destructive: true })) {
      try {
        await vendorAdminApi.deleteBrandStore(id);
        toast({ title: "Success", description: "Brand store deleted successfully" });
        fetchData();
      } catch (error) {
        toast({ variant: "destructive", title: "Error", description: apiErrorMessage(error, "Failed to delete brand store") });
      }
    }
  };

  const handleViewClient = (client: Client) => {
    setSelectedClient(client);
    setIsClientDetailsOpen(true);
  };
  // Filter function
  const filterData = (data: Client[]) => {
    return data.filter((item) => {
      // Search filter
      const matchesSearch =
        item.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.contact.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.clientId.toLowerCase().includes(searchQuery.toLowerCase());

      // Status filter
      const matchesStatus =
        statusFilter === 'all' ||
        item.status.toLowerCase() === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  };

  const filteredRequests = filterData(allRequests);
  const filteredClients = filterData(allClients);

  // Count pending requests
  const pendingCount = allRequests.filter(r => r.status === 'Pending').length;

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Brand Store</h1>
            <p className="text-sm text-gray-500 mt-1">Manage products, categories, and inventory</p>
          </div>
          <Button
            className="bg-brand-600 hover:bg-brand-700 text-white"
            onClick={handleAddNewClient}
          >
            + Add New Client
          </Button>
        </div>
        <TabGroup
          tabs={[
            { id: 'requests', label: 'Store Request', count: metaCounts.pending },
            { id: 'active', label: 'Active Clients', count: metaCounts.active },
          ]}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />


        <SearchFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder={activeTab === 'requests' ? 'Search requests...' : 'Search clients'}
          filters={[
            {
              value: statusFilter,
              onChange: setStatusFilter,
              placeholder: 'All Status',
              options: [
                { value: 'all', label: 'All Status' },
                { value: 'active', label: 'Active' },
                { value: 'pending', label: 'Pending' },
                { value: 'approved', label: 'Approved' },
              ],
            },
          ]}
        />

        {/* Content Based on Active Tab */}
        {activeTab === 'active' ? (
          <div className="bg-white rounded-lg border">
            <div className="grid grid-cols-7 gap-4 p-4 border-b bg-gray-50 text-sm font-semibold text-gray-700">
              <div>Company</div>
              <div>Contact</div>
              <div>Employees</div>
              <div>Voucher Usage</div>
              <div>Orders</div>
              <div>Status</div>
              <div>Actions</div>
            </div>

            <div className="divide-y">
              {filteredClients.length > 0 ? (
                filteredClients.map((client) => (
                  <div key={client.id} className="grid grid-cols-7 gap-4 p-4 items-center">
                    <div>
                      <div className="font-semibold text-gray-900">{client.company}</div>
                      <div className="text-xs text-gray-500">{client.clientId}</div>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{client.contact}</div>
                      <div className="text-xs text-gray-500">{client.email}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-gray-400" />
                      <span className="font-medium">{client.employeeCount}</span>
                      <ExternalLink
                        className="w-3.5 h-3.5 text-brand-600 cursor-pointer hover:text-brand-700"
                        onClick={() => handleViewEmployees(client.id)}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-gray-900">
                        ₹{client.voucherUsage.toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500">
                        of ₹{client.voucherTotal.toLocaleString()}
                      </div>
                      <Progress
                        value={(client.voucherUsage / client.voucherTotal) * 100}
                        className="h-1.5 bg-gray-100"
                      />
                    </div>
                    <div className="font-medium text-gray-900">{client.orders}</div>
                    <div>
                      <Badge className="bg-success-100 text-success-700 hover:bg-success-100 border-0">
                        {client.status}
                      </Badge>
                    </div>
                    <div className="flex gap-1">
                      <button aria-label="View"
                        onClick={() => handleViewClient(client)}
                        className="p-1.5 hover:bg-gray-100 rounded">
                        <Eye className="w-4 h-4 text-gray-600" />
                      </button>
                      <button aria-label="Edit"
                        onClick={() => handleEditClient(client)}
                        className="p-1.5 hover:bg-gray-100 rounded">
                        <Edit className="w-4 h-4 text-gray-600" />
                      </button>
                      <button aria-label="Delete" 
                        onClick={() => handleDeleteClient(client.id)}
                        className="p-1.5 hover:bg-gray-100 rounded">
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-gray-500">
                  No clients found matching your search criteria
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRequests.length > 0 ? (
              filteredRequests.map((request) => (
                <div key={request.id} className="bg-white rounded-lg border p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex gap-3 items-center">
                      <h3 className="text-base font-semibold text-gray-900">{request.company}</h3>
                      <Badge
                        className={`${request.status === 'PENDING'
                            ? 'bg-warning-100 text-warning-800 border-warning-200'
                            : request.status === 'ACTIVE'
                              ? 'bg-success-100 text-success-800 border-success-200'
                              : request.status === 'SUSPENDED'
                                ? 'bg-brand-100 text-brand-700 border-brand-100'
                                : 'bg-info-100 text-info-800 border-info-200'
                          } hover:bg-opacity-100 border`}
                      >
                        {request.status}
                      </Badge>
                      {request.status === 'PENDING' && (
                        <Badge variant="outline" className="font-normal">
                          New Request
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleViewRequest(request)}
                        variant="outline" size="sm" className="gap-2">
                        <Eye className="w-4 h-4" />
                        View Details
                      </Button>

                      {/* Show buttons based on status */}
                      {request.status === 'PENDING' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-brand-600 border-brand-600 hover:bg-brand-50"
                            onClick={() => handleRejectRequest(request.id)}
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            className="bg-brand-600 hover:bg-brand-700 text-white"
                            onClick={() => handleOpenApprovalDialog(request)}
                          >
                            Approve
                          </Button>
                        </>
                      )}

                      {request.status === 'ACTIVE' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-brand-600 border-brand-600 hover:bg-brand-50"
                            onClick={() => handleRejectRequest(request.id)}
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            className="bg-gray-300 text-gray-500 cursor-not-allowed"
                            disabled
                          >
                            Approve
                          </Button>
                        </>
                      )}

                      {request.status === 'SUSPENDED' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-gray-400 border-gray-300 cursor-not-allowed"
                            disabled
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            className="bg-brand-600 hover:bg-brand-700 text-white"
                          >
                            Approve
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-6 mb-3 text-sm text-gray-600">
                    <div className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" />
                      <span>{request.contact}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5" />
                      <span>{request.phone}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      <span>{request.employeeCount} employees</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{request.date}</span>
                    </div>
                  </div>

                  <p className="text-sm text-gray-700">{request.message}</p>
                </div>
              ))
            ) : (
              <div className="bg-white rounded-lg border p-8 text-center text-gray-500">
                No requests found matching your search criteria
              </div>
            )}
          </div>

        )}
      </div>

      {/* Add/Edit Client Dialog */}
      <Dialog open={isAddClientDialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent layout="sections" className="max-w-2xl">
          <DialogHeader className="shrink-0 border-b pr-12 px-6 pt-6 pb-4">
            <DialogTitle className="text-lg font-semibold">
              {isEditMode ? 'Edit Client Details' : 'Add New Client For Brand Store'}
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-600">
              {isEditMode
                ? 'Update client information and brand store details.'
                : 'add new Client for brand Store with complete details and it will reflect in landing page.'}
            </DialogDescription>
          </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5">

          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Company Name*</label>
                <Input
                  placeholder="Enter Company Name"
                  className="bg-surface-light"
                  value={newClient.companyName}
                  onChange={(e) => { setNewClient({ ...newClient, companyName: e.target.value }); clearError("companyName"); }}
                  aria-invalid={!!clientErrors.companyName}
                />
                {fieldError("companyName")}
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Company admin Email ID{!isEditMode && "*"}</label>
                <Input
                  placeholder="Enter email id"
                  type="email"
                  className="bg-surface-light"
                  value={newClient.adminEmail}
                  onChange={(e) => { setNewClient({ ...newClient, adminEmail: e.target.value }); clearError("adminEmail"); }}
                  aria-invalid={!!clientErrors.adminEmail}
                />
                {fieldError("adminEmail")}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Industry*</label>
                <Input
                  placeholder="Enter Industry Name"
                  className="bg-surface-light"
                  value={newClient.industry}
                  onChange={(e) => { setNewClient({ ...newClient, industry: e.target.value }); clearError("industry"); }}
                  aria-invalid={!!clientErrors.industry}
                />
                {fieldError("industry")}
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Employee Count</label>
                <Input
                  placeholder="100"
                  type="number"
                  className="bg-surface-light"
                  value={newClient.employeeCount}
                  onChange={(e) => { setNewClient({ ...newClient, employeeCount: e.target.value }); clearError("employeeCount"); }}
                  aria-invalid={!!clientErrors.employeeCount}
                />
                {fieldError("employeeCount")}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Contact Person *</label>
                <Input
                  placeholder="Enter Contact Person Name"
                  className="bg-surface-light"
                  value={newClient.contactPerson}
                  onChange={(e) => { setNewClient({ ...newClient, contactPerson: e.target.value }); clearError("contactPerson"); }}
                  aria-invalid={!!clientErrors.contactPerson}
                />
                {fieldError("contactPerson")}
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Mobile Number *</label>
                <Input
                  placeholder="Enter Mobile Number"
                  inputMode="tel"
                  className="bg-surface-light"
                  value={newClient.mobileNumber}
                  onChange={(e) => { setNewClient({ ...newClient, mobileNumber: e.target.value }); clearError("mobileNumber"); }}
                  aria-invalid={!!clientErrors.mobileNumber}
                />
                {fieldError("mobileNumber")}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Address</label>
              <Textarea
                placeholder="Type your Address here..."
                className="bg-surface-light min-h-[100px] resize-none"
                value={newClient.address}
                onChange={(e) => setNewClient({ ...newClient, address: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">Message</label>
              <Textarea
                placeholder="Type your Message here..."
                className="bg-surface-light min-h-[100px] resize-none"
                value={newClient.message}
                onChange={(e) => setNewClient({ ...newClient, message: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                {isEditMode ? 'Update Logo' : 'Add Logo'}
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8">
                <div className="flex flex-col items-center justify-center text-center">
                  <Upload className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600">
                    <label className="text-brand-600 underline cursor-pointer">
                      Click to upload
                      <input
                        type="file"
                        className="hidden"
                        accept="image/png"
                        onChange={handleFileChange}
                      />
                    </label>
                    {' '}or drag and drop
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Only PNG less than 2MB
                  </p>
                  <p className="text-xs text-gray-400">
                    Upload size only : W:216px by H: 28 px
                  </p>
                </div>
              </div>
              {logoFile && (
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm text-gray-700">{logoFile.name}</span>
                  <button aria-label="Close" onClick={() => setLogoFile(null)}>
                    <X className="w-4 h-4 text-gray-500" />
                  </button>
                </div>
              )}
            </div>

            {!isEditMode && (
              <div className="bg-info-50 border border-info-200 rounded-lg p-3 flex gap-2">
                <div className="text-info-600 mt-0.5">ⓘ</div>
                <p className="text-sm text-info-800">
                  The admin will receive an email with login credentials and instructions to access the brand store.
                </p>
              </div>
            )}
          </div>

          </div>
<div className="flex justify-between gap-3 shrink-0 flex-wrap items-center justify-end px-6 py-4 border-t bg-gray-50/70">
            <Button
              variant="outline"
              onClick={handleCloseDialog}
              className="flex-1"
            >
              {isEditMode ? 'Cancel' : 'Discard'}
            </Button>
            <Button
              onClick={handleSaveClient}
              className="flex-1 bg-brand-600 hover:bg-brand-700 text-white"
            >
              {isEditMode ? 'Update Client' : 'Save'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <ClientDetailsModal
        open={isClientDetailsOpen}
        onClose={() => {
          setIsClientDetailsOpen(false);
          setSelectedClient(null);
        }}
        client={selectedClient}
      />
      <RequestDetailsModal
        open={isRequestDetailsOpen}
        onClose={() => {
          setIsRequestDetailsOpen(false);
          setSelectedRequest(null);
        }}
        request={selectedRequest}
        onApprove={(id) => {
          const req = allRequests.find(r => r.id === id);
          if (req) handleOpenApprovalDialog(req);
        }}
        onReject={handleRejectRequest}
      />

      <Dialog open={isApprovalDialogOpen} onOpenChange={setIsApprovalDialogOpen}>
        <DialogContent layout="sections" className="sm:max-w-[500px]">
          <DialogHeader className="shrink-0 border-b pr-12 px-6 pt-6 pb-4">
            <DialogTitle>Approve Brand Store Request</DialogTitle>
            <DialogDescription>
              Are you sure you want to approve this request? You can optionally upload a brand logo before approving.
            </DialogDescription>
          </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5">
          <div className="py-4">
            <h3 className="text-sm font-bold text-gray-900 mb-3">Add Logo (Optional)</h3>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
              <div className="flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-2">
                  <Upload className="w-6 h-6 text-gray-400" />
                </div>
                <p className="text-sm text-gray-600 mb-1">
                  <label className="text-brand-600 font-medium cursor-pointer hover:text-brand-700">
                    Click to upload
                    <input
                      type="file"
                      className="hidden"
                      accept="image/png"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setApprovalLogoFile(e.target.files[0]);
                        }
                      }}
                    />
                  </label>
                  {' '}or drag and drop
                </p>
                <p className="text-xs text-gray-500">Only PNG less than 2MB</p>
              </div>
            </div>
            {approvalLogoFile && (
              <div className="mt-3 flex items-center justify-between p-2.5 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-700">{approvalLogoFile.name}</span>
                <button aria-label="Close" onClick={() => setApprovalLogoFile(null)}>
                  <X className="w-4 h-4 text-gray-500 hover:text-gray-700" />
                </button>
              </div>
            )}
          </div>
          </div>
<div className="flex justify-end gap-3 shrink-0 flex-wrap items-center px-6 py-4 border-t bg-gray-50/70">
            <Button variant="outline" onClick={() => setIsApprovalDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={confirmApproval} className="bg-brand-600 hover:bg-brand-700 text-white">
              Confirm Approval
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default BrandStoresPage;
