import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import {
  fetchEnquiries,
  fetchEnquiryDetails,
  updateEnquiryMeta,
  replyToEnquiry,
  clearSelectedEnquiry
} from '@/lib/features/enquiryAdminSlice';
import { EnquiryStatus, EnquiryPriority } from '@/api/enquiryAdminApi';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import {
  Search,
  MessageSquare,
  Clock,
  User,
  AlertCircle,
  Inbox,
  ChevronRight,
  Send,
  Mail,
  Phone,
  Building2,
  Calendar,
  Briefcase
} from 'lucide-react';

const CustomerInquiriesPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  
  const { enquiries, selectedEnquiry, loading, actionLoading } = useSelector(
    (state: RootState) => state.enquiryAdmin
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | 'ALL'>('ALL');
  const [replyMessage, setReplyMessage] = useState('');

  useEffect(() => {
    dispatch(fetchEnquiries(statusFilter === 'ALL' ? undefined : { status: statusFilter }));
  }, [dispatch, statusFilter]);

  const handleSelectEnquiry = (id: number) => {
    dispatch(fetchEnquiryDetails(id));
  };

  const handleUpdateStatus = async (status: EnquiryStatus) => {
    if (!selectedEnquiry) return;
    try {
      await dispatch(
        updateEnquiryMeta({ enquiryId: selectedEnquiry.id, data: { status } })
      ).unwrap();
      toast({
        title: 'Status Updated',
        description: `Enquiry status changed to ${status}`,
      });
    } catch (err: any) {
      toast({
        title: 'Update Failed',
        description: err || 'Failed to update status',
        variant: 'destructive',
      });
    }
  };

  const handleUpdatePriority = async (priority: EnquiryPriority) => {
    if (!selectedEnquiry) return;
    try {
      await dispatch(
        updateEnquiryMeta({ enquiryId: selectedEnquiry.id, data: { priority } })
      ).unwrap();
      toast({
        title: 'Priority Updated',
        description: `Enquiry priority set to ${priority}`,
      });
    } catch (err: any) {
      toast({
        title: 'Update Failed',
        description: err || 'Failed to update priority',
        variant: 'destructive',
      });
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnquiry || !replyMessage.trim()) return;

    try {
      await dispatch(
        replyToEnquiry({
          enquiryId: selectedEnquiry.id,
          data: { message: replyMessage }
        })
      ).unwrap();
      
      toast({
        title: 'Reply Sent',
        description: 'Your reply has been logged and sent to the customer.',
      });
      setReplyMessage('');
      // Reload details to capture the updated replies timeline
      dispatch(fetchEnquiryDetails(selectedEnquiry.id));
    } catch (err: any) {
      toast({
        title: 'Reply Failed',
        description: err || 'Failed to send reply',
        variant: 'destructive',
      });
    }
  };

  // Filter list locally by search term
  const filteredEnquiries = enquiries.filter(enq =>
    enq.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    enq.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    enq.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: EnquiryStatus) => {
    switch (status) {
      case 'NEW':
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200 border-none px-2.5 py-0.5 rounded-full font-medium">New</Badge>;
      case 'IN_PROGRESS':
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200 border-none px-2.5 py-0.5 rounded-full font-medium">In Progress</Badge>;
      case 'CLOSED':
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-200 border-none px-2.5 py-0.5 rounded-full font-medium">Closed</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority: EnquiryPriority) => {
    switch (priority) {
      case 'HIGH':
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-200 border-none px-2.5 py-0.5 rounded-full font-medium">High</Badge>;
      case 'MEDIUM':
        return <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-200 border-none px-2.5 py-0.5 rounded-full font-medium">Medium</Badge>;
      case 'LOW':
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-200 border-none px-2.5 py-0.5 rounded-full font-medium">Low</Badge>;
      default:
        return <Badge>{priority}</Badge>;
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <AdminLayout>
      <div className="p-0 space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Customer Inquiries</h1>
            <p className="text-gray-500">View and respond to incoming platform support tickets and sales leads.</p>
          </div>
        </div>

        {/* Dashboard Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left panel: Ticket List */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="shadow-md border border-gray-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <Inbox className="w-5 h-5 text-gray-500" />
                  Inquiries Inbox ({filteredEnquiries.length})
                </CardTitle>
                <div className="flex flex-col sm:flex-row gap-2 mt-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search inquiries..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="pl-9 h-9"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value as EnquiryStatus | 'ALL')}
                    className="h-9 px-3 py-1 text-sm border rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="NEW">New</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[600px] overflow-y-auto divide-y divide-gray-100">
                  {loading && enquiries.length === 0 ? (
                    <div className="p-6 text-center text-gray-500">Loading inbox...</div>
                  ) : filteredEnquiries.length === 0 ? (
                    <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                      <Inbox className="w-8 h-8 opacity-40" />
                      <span>No inquiries found</span>
                    </div>
                  ) : (
                    filteredEnquiries.map(enq => (
                      <button
                        key={enq.id}
                        onClick={() => handleSelectEnquiry(enq.id)}
                        className={`w-full text-left p-4 hover:bg-gray-50 transition-colors flex justify-between items-start gap-3 ${
                          selectedEnquiry?.id === enq.id ? 'bg-blue-50/50 hover:bg-blue-50' : ''
                        }`}
                      >
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-gray-900 text-sm truncate">{enq.full_name}</span>
                            <span className="text-xs text-gray-400">&bull;</span>
                            <span className="text-xs text-gray-400 font-normal">{formatDate(enq.created_at)}</span>
                          </div>
                          <p className="text-sm font-semibold text-gray-700 truncate">{enq.subject}</p>
                          <div className="flex items-center gap-2">
                            {getStatusBadge(enq.status)}
                            {getPriorityBadge(enq.priority)}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-400 self-center flex-shrink-0" />
                      </button>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right panel: Detailed inquiry view & reply */}
          <div className="lg:col-span-7">
            {selectedEnquiry ? (
              <Card className="shadow-md border border-gray-200">
                <CardHeader className="pb-4 border-b border-gray-100 bg-gray-50/50">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-xl font-bold text-gray-900">{selectedEnquiry.subject}</h2>
                      </div>
                      <p className="text-sm text-gray-500 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Submitted on {formatDate(selectedEnquiry.created_at)}
                      </p>
                    </div>

                    {/* Metadata quick-controls */}
                    <div className="flex items-center gap-2 self-start sm:self-center flex-wrap">
                      <select
                        value={selectedEnquiry.status}
                        onChange={e => handleUpdateStatus(e.target.value as EnquiryStatus)}
                        disabled={actionLoading}
                        className="h-8 text-xs font-semibold px-2 py-0.5 border rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="NEW">New</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="CLOSED">Closed</option>
                      </select>
                      
                      <select
                        value={selectedEnquiry.priority}
                        onChange={e => handleUpdatePriority(e.target.value as EnquiryPriority)}
                        disabled={actionLoading}
                        className="h-8 text-xs font-semibold px-2 py-0.5 border rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="LOW">Low Priority</option>
                        <option value="MEDIUM">Medium Priority</option>
                        <option value="HIGH">High Priority</option>
                      </select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  {/* Sender Profile Contact Card */}
                  <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2 text-gray-700">
                      <User className="w-4 h-4 text-gray-400" />
                      <span className="font-semibold text-gray-900">{selectedEnquiry.full_name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-700">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <a href={`mailto:${selectedEnquiry.email}`} className="text-blue-600 hover:underline truncate">{selectedEnquiry.email}</a>
                    </div>
                    <div className="flex items-center gap-2 text-gray-700">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <span>{selectedEnquiry.phone_number}</span>
                    </div>
                    {selectedEnquiry.company_name && (
                      <div className="flex items-center gap-2 text-gray-700">
                        <Building2 className="w-4 h-4 text-gray-400" />
                        <span>{selectedEnquiry.company_name}</span>
                      </div>
                    )}
                  </div>

                  {/* Primary enquiry ticket message */}
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Inquiry Message</h3>
                    <div className="p-5 bg-blue-50/20 border border-blue-100 rounded-xl text-gray-800 text-sm whitespace-pre-wrap leading-relaxed shadow-inner">
                      {selectedEnquiry.message}
                    </div>
                  </div>

                  {/* Reply Timeline history */}
                  <div className="space-y-4 pt-4 border-t border-gray-100">
                    <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-gray-500" />
                      Response History ({selectedEnquiry.replies?.length || 0})
                    </h3>

                    {selectedEnquiry.replies && selectedEnquiry.replies.length > 0 ? (
                      <div className="space-y-3 pl-2 border-l-2 border-gray-100">
                        {selectedEnquiry.replies.map(reply => (
                          <div key={reply.id} className="relative pl-6 space-y-1">
                            <span className="absolute -left-[31px] top-1.5 w-2 h-2 rounded-full bg-blue-500 border border-white" />
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm text-gray-900">Admin Response</span>
                              <span className="text-xs text-gray-400">&bull;</span>
                              <span className="text-xs text-gray-400">{formatDate(reply.created_at)}</span>
                            </div>
                            <div className="p-3 bg-gray-50 rounded-lg text-sm text-gray-700 border border-gray-100 leading-normal">
                              {reply.message}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-400 italic pl-1">No responses logged yet for this inquiry.</p>
                    )}
                  </div>

                  {/* New response reply dialog */}
                  {selectedEnquiry.status !== 'CLOSED' ? (
                    <form onSubmit={handleSendReply} className="space-y-3 pt-4 border-t border-gray-100">
                      <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Write a Response</h4>
                      <Textarea
                        placeholder="Type your reply to the customer here. Submitting will register the message and notify them..."
                        value={replyMessage}
                        onChange={e => setReplyMessage(e.target.value)}
                        rows={4}
                        required
                        disabled={actionLoading}
                        className="resize-none"
                      />
                      <div className="flex justify-end">
                        <Button
                          type="submit"
                          disabled={actionLoading || !replyMessage.trim()}
                          className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 h-9"
                        >
                          <Send className="w-4 h-4" />
                          <span>{actionLoading ? 'Sending...' : 'Send Reply'}</span>
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <div className="p-4 bg-green-50/50 border border-green-200 rounded-xl text-center text-sm text-green-800 font-medium">
                      This inquiry ticket has been marked CLOSED. Reopen status above if you need to post further replies.
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card className="shadow-sm border border-gray-200 h-96 flex flex-col items-center justify-center text-center p-6 text-gray-400">
                <AlertCircle className="w-12 h-12 mb-3 opacity-30 text-gray-400" />
                <h3 className="font-semibold text-lg text-gray-500 mb-1">No Inquiry Selected</h3>
                <p className="text-sm max-w-xs">Select an inquiry from the inbox sidebar to view details, update ticket properties, or respond to the client.</p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default CustomerInquiriesPage;
