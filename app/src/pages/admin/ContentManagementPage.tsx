import { EmptyState } from "@/components/feedback/EmptyState";
import { apiErrorMessage } from "@/lib/apiError";
import { confirmAction } from "@/lib/notify";
import React, { useEffect, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Eye,
  Download,
  ThumbsUp,
  FileText,
  Pencil,
  MoreVertical,
  Search,
  Trash2,
  Archive,
  Calendar,
  Upload,
  Loader2
} from 'lucide-react';
import { AddBlogModal } from '@/components/admin/AddBlogModal';
import { AddCaseStudyModal } from '@/components/admin/AddCaseStudyModal';
import { AddCatalogueModal } from '@/components/admin/AddCatalogueModal';
import cmsAdminApi, { BlogResponse, CaseStudyResponse, CatalogueResponse } from '@/api/cmsAdminApi';
import themeMultiStepApi from '@/api/themeMultiStepApi';
import bannerAdminApi, { BannerResponse, BANNER_TARGET_PAGES, bannerTargetLabel } from '@/api/bannerAdminApi';
import { AddBannerModal } from '@/components/admin/AddBannerModal';
import { useToast } from '@/hooks/use-toast';

type ContentType = 'blogs' | 'case-studies' | 'catalogue' | 'banners';

interface ContentMetrics {
  total: number;
  published: number;
  drafts: number;
  views?: number;
  downloads?: number;
}

const ContentManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = React.useState<ContentType>('banners');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState('all');
  const [statusFilter, setStatusFilter] = React.useState('all');

  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [totalPages, setTotalPages] = useState(1);

  const [isBlogModalOpen, setIsBlogModalOpen] = useState(false);
  const [isBlogEditMode, setIsBlogEditMode] = useState(false);
  const [selectedBlogData, setSelectedBlogData] = useState<any>(null);

  const [selectedBlogIds, setSelectedBlogIds] = useState<number[]>([]);

  const [isCaseStudyModalOpen, setIsCaseStudyModalOpen] = useState(false);
  const [isCaseStudyEditMode, setIsCaseStudyEditMode] = useState(false);
  const [selectedCaseStudyData, setSelectedCaseStudyData] = useState<any>(null);
  const [selectedCaseStudyIds, setSelectedCaseStudyIds] = useState<number[]>([]);

  const [isCatalogueModalOpen, setIsCatalogueModalOpen] = useState(false);
  const [isCatalogueEditMode, setIsCatalogueEditMode] = useState(false);
  const [selectedCatalogueData, setSelectedCatalogueData] = useState<any>(null);
  const [selectedCatalogueIds, setSelectedCatalogueIds] = useState<number[]>([]);

  const [blogs, setBlogs] = useState<BlogResponse[]>([]);
  const [caseStudies, setCaseStudies] = useState<CaseStudyResponse[]>([]);
  const [catalogues, setCatalogues] = useState<CatalogueResponse[]>([]);
  const [banners, setBanners] = useState<BannerResponse[]>([]);
  const [targetPageFilter, setTargetPageFilter] = useState('all');
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
  const [isBannerEditMode, setIsBannerEditMode] = useState(false);
  const [selectedBannerData, setSelectedBannerData] = useState<any>(null);

  const [themesList, setThemesList] = useState<{ id: number, title: string }[]>([]);
  const [catalogueCategories, setCatalogueCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const params: any = {
        page,
        page_size: pageSize,
        search: searchQuery || undefined,
        status_filter: statusFilter !== 'all' ? statusFilter : undefined,
      };

      if (activeTab === 'blogs') {
        const res = await cmsAdminApi.getBlogs(params);
        setBlogs(res.data || []);
        setTotalPages(res.meta?.pages || 1);
      } else if (activeTab === 'case-studies') {
        const res = await cmsAdminApi.getCaseStudies(params);
        setCaseStudies(res.data || []);
        setTotalPages(res.meta?.pages || 1);
      } else if (activeTab === 'catalogue') {
        if (categoryFilter !== 'all') {
          params.category_id = categoryFilter === 'corporate-gifts' ? 1 : categoryFilter === 'promotional-items' ? 2 : categoryFilter === 'tech-gadgets' ? 3 : 4;
        }
        params.status = params.status_filter;
        delete params.status_filter;
        const res = await cmsAdminApi.getCatalogues(params);
        setCatalogues(res.data || []);
        setTotalPages(res.meta?.pages || 1);
      } else if (activeTab === 'banners') {
        const res = await bannerAdminApi.getBanners();
        setBanners(res.data || []);
        setTotalPages(1); // Assuming banners API is unpaginated for now
      }
    } catch (error: any) {
      toast({
        title: `Error loading ${activeTab}`,
        description: error.message || 'Failed to fetch content from server',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    loadData();
    if (activeTab === 'catalogue' && themesList.length === 0) {
      themeMultiStepApi.listThemes({ page: 1, page_size: 100 })
        .then(res => setThemesList(res.themes.map(t => ({ id: t.id, title: t.title }))))
        .catch(err => console.error('Failed to load themes', err));
        
      cmsAdminApi.getCatalogueCategories()
        .then(res => setCatalogueCategories(res))
        .catch(err => console.error('Failed to load catalogue categories', err));
    }
  }, [activeTab]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 500);
    return () => clearTimeout(timer);
  }, [page, searchQuery, statusFilter, categoryFilter]);

  const handleBulkDeleteBlogs = async () => {
    if (!selectedBlogIds.length) return;
    if (!await confirmAction({ description: `Are you sure you want to delete ${selectedBlogIds.length} blogs?`, confirmLabel: "Delete", destructive: true })) return;
    try {
      await cmsAdminApi.bulkDeleteBlogs(selectedBlogIds);
      toast({ title: 'Success', description: `Deleted ${selectedBlogIds.length} blogs.` });
      setSelectedBlogIds([]);
      loadData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete blogs', variant: 'destructive' });
    }
  };

  const handleBulkStatusBlogs = async (isActive: boolean) => {
    if (!selectedBlogIds.length) return;
    try {
      await cmsAdminApi.bulkUpdateBlogStatus(selectedBlogIds, isActive);
      toast({ title: 'Success', description: `Updated ${selectedBlogIds.length} blogs.` });
      setSelectedBlogIds([]);
      loadData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update blogs status', variant: 'destructive' });
    }
  };

  const handleBulkDeleteCaseStudies = async () => {
    if (!selectedCaseStudyIds.length) return;
    if (!await confirmAction({ description: `Are you sure you want to delete ${selectedCaseStudyIds.length} case studies?`, confirmLabel: "Delete", destructive: true })) return;
    try {
      await cmsAdminApi.bulkDeleteCaseStudies(selectedCaseStudyIds);
      toast({ title: 'Success', description: `Deleted ${selectedCaseStudyIds.length} case studies.` });
      setSelectedCaseStudyIds([]);
      loadData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete case studies', variant: 'destructive' });
    }
  };

  const handleBulkStatusCaseStudies = async (status: string) => {
    if (!selectedCaseStudyIds.length) return;
    try {
      await cmsAdminApi.bulkUpdateCaseStudyStatus(selectedCaseStudyIds, status);
      toast({ title: 'Success', description: `Updated ${selectedCaseStudyIds.length} case studies.` });
      setSelectedCaseStudyIds([]);
      loadData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update case studies status', variant: 'destructive' });
    }
  };

  const handleBulkDeleteCatalogues = async () => {
    if (!selectedCatalogueIds.length) return;
    if (!await confirmAction({ description: `Are you sure you want to delete ${selectedCatalogueIds.length} catalogues?`, confirmLabel: "Delete", destructive: true })) return;
    try {
      await cmsAdminApi.bulkDeleteCatalogues(selectedCatalogueIds);
      toast({ title: 'Success', description: `Deleted ${selectedCatalogueIds.length} catalogues.` });
      setSelectedCatalogueIds([]);
      loadData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to delete catalogues', variant: 'destructive' });
    }
  };

  const handleBulkStatusCatalogues = async (status: string) => {
    if (!selectedCatalogueIds.length) return;
    try {
      await cmsAdminApi.bulkUpdateCatalogueStatus(selectedCatalogueIds, status);
      toast({ title: 'Success', description: `Updated ${selectedCatalogueIds.length} catalogues.` });
      setSelectedCatalogueIds([]);
      loadData();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to update catalogues status', variant: 'destructive' });
    }
  };

  const handleSaveCaseStudy = async (data: any) => {
    toast({
      title: data.id ? 'Updating case study' : 'Saving case study',
      description: 'Step 1 of 2: Saving metadata...',
    });
    try {
      // Parse employee count & budget safely
      const empCount = data.employeeCount ? parseInt(data.employeeCount) : null;
      const budgetVal = data.budget ? parseFloat(data.budget) : null;
      const parsedHighlights = data.outstandingResults
        ? data.outstandingResults.split('\n').map((h: string) => h.trim()).filter(Boolean)
        : [];

      let caseStudyId = data.id;

      // Step 1: Create or update metadata
      const caseStudyData = {
        title: data.title,
        status: data.status.toLowerCase(),
        is_featured: data.featuredCaseStudy,
        client_name: data.clientName,
        industry: data.clientIndustry,
        employee_count: empCount,
        duration: data.duration,
        budget: budgetVal,
        published_at: data.publishDate ? new Date(data.publishDate).toISOString() : null,
        challenge: data.challenge,
        solution: data.solution,
        result: data.result,
        implementation_process: data.implementationProcess,
        implementation_details: data.implementationDetails,
        highlights: parsedHighlights,
        meta_description: data.metaDescription,
        author_name: data.authorName,
        position: data.positionTitle,
      };

      if (caseStudyId) {
        await cmsAdminApi.updateCaseStudy(caseStudyId, caseStudyData);
      } else {
        const caseStudy = await cmsAdminApi.createCaseStudy(caseStudyData);
        caseStudyId = caseStudy.id;
      }

      // Step 2: Upload media
      if (data.desktopBanner || data.mobileBanner || data.thumbnail) {
        toast({
          title: data.id ? 'Updating case study' : 'Saving case study',
          description: 'Step 2 of 2: Uploading banner and thumbnail media...',
        });
        await cmsAdminApi.uploadCaseStudyMedia(caseStudyId, data.desktopBanner, data.mobileBanner, data.thumbnail);
      }

      toast({
        title: 'Success',
        description: data.id ? 'Case Study updated successfully!' : 'Case Study created successfully!',
      });
      loadData();
    } catch (error) {
      toast({
        title: data.id ? 'Failed to update case study' : 'Failed to create case study',
        description: apiErrorMessage(error, 'An error occurred during creation'),
        variant: 'destructive',
      });
    }
  };

  const handleSaveCatalogue = async (data: any): Promise<{ ok: boolean; id?: number }> => {
    let catalogueId = data.id;
    toast({
      title: data.id ? 'Updating catalogue' : 'Saving catalogue',
      description: 'Step 1 of 2: Saving metadata...',
    });
    try {
      const catalogueData = {
        title: data.title,
        slug: data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
        description: data.description,
        status: data.status.toUpperCase(),
        is_featured: data.featuredCatalogue,
        product_count: data.productCount,
        price_range: data.priceRange,
        pages: data.pages,
        category_id: parseInt(data.category),
        meta_description: data.metaDescription,
        published_at: data.publishDate ? new Date(data.publishDate).toISOString() : null,
        theme_ids: data.themeIds,
      };

      if (catalogueId) {
        await cmsAdminApi.updateCatalogue(catalogueId, catalogueData);
      } else {
        const catalogue = await cmsAdminApi.createCatalogue(catalogueData);
        catalogueId = catalogue.id;
      }

      // Step 2: Upload media
      if (data.catalogueFile) {
        toast({
          title: data.id ? 'Updating catalogue' : 'Saving catalogue',
          description: 'Step 2: Uploading PDF document...',
        });
        await cmsAdminApi.uploadCataloguePdf(catalogueId, data.catalogueFile);
      }

      if (data.thumbnail) {
        toast({
          title: data.id ? 'Updating catalogue' : 'Saving catalogue',
          description: 'Step 2: Uploading thumbnail...',
        });
        await cmsAdminApi.uploadCatalogueThumbnail(catalogueId, data.thumbnail);
      }

      toast({
        title: 'Success',
        description: data.id ? 'Catalogue updated successfully!' : 'Catalogue created successfully!',
      });
      loadData();
      return { ok: true, id: catalogueId };
    } catch (error) {
      toast({
        title: data.id ? 'Failed to update catalogue' : catalogueId ? 'Catalogue saved, but an upload failed' : 'Failed to create catalogue',
        description: apiErrorMessage(error, 'An error occurred during creation'),
        variant: 'destructive',
      });
      if (catalogueId) loadData();
      // the modal stays open; if the record was created, its id is passed back so a retry updates it
      return { ok: false, id: catalogueId };
    }
  };

  const handleDeleteItem = async (id: number) => {
    if (!await confirmAction({ description: `Are you sure you want to delete this ${activeTab}?`, confirmLabel: "Delete", destructive: true })) return;
    try {
      if (activeTab === 'blogs') {
        await cmsAdminApi.deleteBlog(id);
      } else if (activeTab === 'case-studies') {
        await cmsAdminApi.deleteCaseStudy(id);
      } else if (activeTab === 'catalogue') {
        await cmsAdminApi.deleteCatalogue(id);
      } else if (activeTab === 'banners') {
        await bannerAdminApi.deleteBanner(id);
      }
      toast({
        title: 'Success',
        description: 'Content deleted successfully',
      });
      loadData();
    } catch (error: any) {
      toast({
        title: 'Delete failed',
        description: error.message || 'Failed to delete item',
        variant: 'destructive',
      });
    }
  };

  const handleToggleBannerStatus = async (banner: BannerResponse) => {
    try {
      await bannerAdminApi.updateBannerStep3(banner.id, {
        is_active: !banner.is_active,
        always_active: banner.always_active,
        start_date: banner.start_date,
        end_date: banner.end_date,
      });
      toast({
        title: 'Success',
        description: `Banner is now ${!banner.is_active ? 'Active' : 'Inactive'}`,
      });
      loadData();
    } catch (error: any) {
      toast({
        title: 'Status toggle failed',
        description: error.message || 'Failed to update banner status',
        variant: 'destructive',
      });
    }
  };

  const handleSaveBanner = async (data: any) => {
    toast({ title: 'Saving banner', description: 'Step 1 of 3: Creating banner metadata...' });
    try {
      const banner = await bannerAdminApi.createBannerStep1({
        title: data.title,
        target_page: data.targetPage || 'home',
        description: data.description,
        meta_description: data.metaDescription,
        redirect_url: data.triggerLink,
      });

      if (data.desktopImage || data.mobileImage) {
        toast({ title: 'Saving banner', description: 'Step 2 of 3: Uploading desktop/mobile images...' });
        await bannerAdminApi.updateBannerStep2(banner.id, data.desktopImage, data.mobileImage);
      }

      toast({ title: 'Saving banner', description: 'Step 3 of 3: Saving schedule and activation settings...' });
      const startDateTime = data.startDate ? new Date(data.startDate).toISOString() : null;
      const endDateTime = data.endDate ? new Date(data.endDate).toISOString() : null;

      await bannerAdminApi.updateBannerStep3(banner.id, {
        is_active: data.status,
        always_active: data.alwaysActive,
        start_date: startDateTime,
        end_date: endDateTime,
      });

      toast({ title: 'Success', description: 'Banner created successfully!' });
      setIsBannerModalOpen(false);
      loadData();
    } catch (error) {
      toast({
        title: 'Failed to save banner',
        description: apiErrorMessage(error, 'An error occurred during banner saving'),
        variant: 'destructive',
      });
    }
  };

  const getTabButton = (tab: ContentType, label: string) => (
    <button
      className={`flex-1 px-6 py-2.5 text-sm font-medium rounded-md transition-colors ${activeTab === tab
        ? 'bg-brand-600 text-white'
        : 'text-gray-600 hover:bg-brand-50'
        }`}
      onClick={() => setActiveTab(tab)}
    >
      {label}
    </button>
  );

  // Compute stats dynamically
  let total = 0;
  let published = 0;
  let drafts = 0;

  if (activeTab === 'blogs') {
    total = blogs.length;
    published = blogs.filter(b => b.status === 'PUBLISHED' || b.schedule?.is_active).length;
    drafts = total - published;
  } else if (activeTab === 'case-studies') {
    total = caseStudies.length;
    published = caseStudies.filter(c => c.status === 'PUBLISHED').length;
    drafts = total - published;
  } else if (activeTab === 'catalogue') {
    total = catalogues.length;
    published = catalogues.filter(c => c.status === 'PUBLISHED').length;
    drafts = total - published;
  } else if (activeTab === 'banners') {
    total = banners.length;
    published = banners.filter(b => b.is_active).length;
    drafts = total - published;
  }

  const renderMetrics = () => {
    const metricsConfig = [
      {
        label: activeTab === 'catalogue' ? 'Total Catalogues' : activeTab === 'banners' ? 'Total Banners' : 'Total Posts',
        value: total,
        bgColor: 'bg-brand-50',
        iconColor: 'text-brand-600'
      },
      {
        label: activeTab === 'banners' ? 'Active' : 'Published',
        value: published,
        bgColor: 'bg-green-50',
        iconColor: 'text-green-600'
      },
      {
        label: activeTab === 'banners' ? 'Inactive' : 'Drafts',
        value: drafts,
        bgColor: 'bg-orange-50',
        iconColor: 'text-orange-600'
      },
    ];

    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {metricsConfig.map((metric, index) => (
          <Card key={index} className="p-6 border-gray-200 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium mb-2">{metric.label}</p>
                <p className="text-3xl font-bold text-gray-900">{metric.value.toLocaleString()}</p>
              </div>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t">
                <span className="text-sm text-gray-500">
                  Page {page} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === totalPages}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </Card>
        ))}
      </div>
    );
  };

  const getAddButtonText = () => {
    switch (activeTab) {
      case 'blogs': return '+ Add New Blog';
      case 'case-studies': return '+ Add New Case Studies';
      case 'catalogue': return '+ Add New Catalogue';
      case 'banners': return '+ Add New Banner';
    }
  };


  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Content Management</h1>
            <p className="text-sm text-gray-500 mt-1">
              Manage Blogs, Case Studies, Catalogues, and Banners across the website
            </p>
          </div>
          <Button
            className="bg-brand-600 hover:bg-brand-700 text-white"
            onClick={() => {
              if (activeTab === 'blogs') {
                setIsBlogEditMode(false);
                setSelectedBlogData(null);
                setIsBlogModalOpen(true);
              }
              else if (activeTab === 'case-studies') {
                setIsCaseStudyEditMode(false);
                setSelectedCaseStudyData(null);
                setIsCaseStudyModalOpen(true);
              }
              else if (activeTab === 'catalogue') {
                setIsCatalogueEditMode(false);
                setSelectedCatalogueData(null);
                setIsCatalogueModalOpen(true);
              }
              else if (activeTab === 'banners') {
                setIsBannerEditMode(false);
                setSelectedBannerData(null);
                setIsBannerModalOpen(true);
              }
            }}
          >
            {getAddButtonText()}
          </Button>
        </div>

        <div className="flex gap-2 mb-6 bg-brand-100 py-1 px-2 rounded-lg overflow-x-auto">
          {getTabButton('banners', 'Banners')}
          {getTabButton('blogs', 'Blogs')}
          {getTabButton('case-studies', 'Case Studies')}
          {getTabButton('catalogue', 'Catalogue')}
        </div>

        {renderMetrics()}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder={`Search ${activeTab.replace('-', ' ')}...`}
              className="pl-9 bg-white"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
            {activeTab === 'catalogue' && (
              <Select value={categoryFilter} onValueChange={(val) => { setCategoryFilter(val); setPage(1); }}>
                <SelectTrigger className="w-full sm:w-[180px] bg-white">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="corporate-gifts">Corporate Gifts</SelectItem>
                  <SelectItem value="promotional-items">Promotional Items</SelectItem>
                  <SelectItem value="tech-gadgets">Tech Gadgets</SelectItem>
                </SelectContent>
              </Select>
            )}

            {activeTab === 'banners' && (
              <Select value={targetPageFilter} onValueChange={(val) => { setTargetPageFilter(val); setPage(1); }}>
                <SelectTrigger className="w-full sm:w-[180px] bg-white">
                  <SelectValue placeholder="All Target Pages" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Target Pages</SelectItem>
                  {BANNER_TARGET_PAGES.filter((pg) => pg.value !== "all").map((pg) => (
                    <SelectItem key={pg.value} value={pg.value}>
                      {pg.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Select value={statusFilter} onValueChange={(val) => { setStatusFilter(val); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-[160px] bg-white">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="draft">Drafts</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
          </div>
        ) : (
          <>
            {/* Blogs Tab content */}
            {activeTab === 'blogs' && (
              <div className="bg-white rounded-lg border">
                <div className="p-4 border-b flex justify-between items-center">
                  <h3 className="font-semibold text-gray-900">Blog Posts ({blogs.length})</h3>
                  {selectedBlogIds.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-700 mr-2">{selectedBlogIds.length} selected</span>
                      <Button size="sm" variant="outline" className="text-destructive hover:bg-destructive/10 border-destructive/30" onClick={handleBulkDeleteBlogs}>
                        <Trash2 className="w-4 h-4 mr-1" /> Delete
                      </Button>
                      <Button size="sm" variant="outline" className="text-success-600 hover:bg-success-50 border-success-200" onClick={() => handleBulkStatusBlogs(true)}>
                        Publish
                      </Button>
                      <Button size="sm" variant="outline" className="text-gray-600 hover:bg-gray-50 border-gray-200" onClick={() => handleBulkStatusBlogs(false)}>
                        Draft
                      </Button>
                    </div>
                  )}
                </div>
                {blogs.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-4 py-3 text-left w-12">
                            <input
                              type="checkbox"
                              className="rounded border-gray-300"
                              checked={selectedBlogIds.length === blogs.length && blogs.length > 0}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedBlogIds(blogs.map(b => b.id));
                                else setSelectedBlogIds([]);
                              }}
                            />
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Post</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Target</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Schedule</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {blogs.map((post) => (
                          <tr key={post.id} className="hover:bg-gray-50">
                            <td className="px-4 py-4">
                              <input
                                type="checkbox"
                                className="rounded border-gray-300"
                                checked={selectedBlogIds.includes(post.id)}
                                onChange={(e) => {
                                  if (e.target.checked) setSelectedBlogIds([...selectedBlogIds, post.id]);
                                  else setSelectedBlogIds(selectedBlogIds.filter(id => id !== post.id));
                                }}
                              />
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                {post.media?.thumbnail ? (
                                  <img
                                    src={post.media.thumbnail}
                                    alt=""
                                    className="w-12 h-12 rounded object-cover border"
                                  />
                                ) : (
                                  <div className="w-12 h-12 rounded bg-gray-100 flex items-center justify-center text-gray-400">
                                    📝
                                  </div>
                                )}
                                <div>
                                  <p className="font-medium text-gray-900">{post.title}</p>
                                  <p className="text-xs text-gray-500">Slug: {post.slug}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <Badge variant="outline" className="capitalize">
                                {post.target?.page || 'landing'}
                              </Badge>
                            </td>
                            <td className="px-4 py-4">
                              <Badge className={`${post.status === 'PUBLISHED' ? 'bg-success-100 text-success-800' : 'bg-gray-100 text-gray-800'} capitalize`}>
                                {post.status.toLowerCase()}
                              </Badge>
                            </td>
                            <td className="px-4 py-4 text-xs text-gray-500">
                              {post.schedule?.always_active ? 'Always Active' : 'Date Schedule'}
                            </td>
                            <td className="px-4 py-4 text-right">
                              <Button aria-label="Edit"
                                variant="ghost"
                                size="sm"
                                className="text-brand-600 hover:text-brand-700 mr-2"
                                onClick={() => {
                                  // Find the full content block logic if exists, or fetch it
                                  // For now, we will construct initialData
                                  const c = post.content?.blocks?.[0]?.value || '';
                                  setIsBlogEditMode(true);
                                  setSelectedBlogData({
                                    id: post.id,
                                    title: post.title,
                                    targetPage: post.target?.page || 'landing',
                                    description: post.content?.description || '',
                                    content: c,
                                    metaDescription: post.seo?.meta_description || '',
                                    triggerLink: post.content?.cta_url || '',
                                    status: post.schedule?.is_active || false,
                                    alwaysActive: post.schedule?.always_active || false,
                                    startDate: post.schedule?.start_date ? post.schedule.start_date.split('T')[0] : '',
                                    endDate: post.schedule?.end_date ? post.schedule.end_date.split('T')[0] : '',
                                    desktopImage: null, // new files only; current images are shown from the URLs
                                    mobileImage: null,
                                    thumbnail: null,
                                    desktopImageUrl: post.media?.desktop_banner || null,
                                    mobileImageUrl: post.media?.mobile_banner || null,
                                    thumbnailUrl: post.media?.thumbnail || null,
                                  });
                                  setIsBlogModalOpen(true);
                                }}
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button aria-label="Delete"
                                variant="ghost"
                                size="sm"
                                className="text-brand-600 hover:text-brand-700"
                                onClick={() => handleDeleteItem(post.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState title="No blog posts found" description="Write a post to share gifting ideas, or adjust the search and filters." />
                )}
              </div>
            )}

            {/* Case Studies tab */}
            {activeTab === 'case-studies' && (
              <div className="bg-white rounded-lg border">
                <div className="p-4 border-b flex justify-between items-center">
                  <h3 className="font-semibold text-gray-900">Case Studies ({caseStudies.length})</h3>
                  {selectedCaseStudyIds.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-700 mr-2">{selectedCaseStudyIds.length} selected</span>
                      <Button size="sm" variant="outline" className="text-destructive hover:bg-destructive/10 border-destructive/30" onClick={handleBulkDeleteCaseStudies}>
                        <Trash2 className="w-4 h-4 mr-1" /> Delete
                      </Button>
                      <Button size="sm" variant="outline" className="text-success-600 hover:bg-success-50 border-success-200" onClick={() => handleBulkStatusCaseStudies('published')}>
                        Publish
                      </Button>
                      <Button size="sm" variant="outline" className="text-gray-600 hover:bg-gray-50 border-gray-200" onClick={() => handleBulkStatusCaseStudies('draft')}>
                        Draft
                      </Button>
                    </div>
                  )}
                </div>
                {caseStudies.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-4 py-3 text-left w-12">
                            <input
                              type="checkbox"
                              className="rounded border-gray-300"
                              checked={selectedCaseStudyIds.length === caseStudies.length && caseStudies.length > 0}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedCaseStudyIds(caseStudies.map(c => c.id));
                                else setSelectedCaseStudyIds([]);
                              }}
                            />
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Client / Industry</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Author</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Budget / Timeline</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {caseStudies.map((cs) => (
                          <tr key={cs.id} className="hover:bg-gray-50">
                            <td className="px-4 py-4">
                              <input
                                type="checkbox"
                                className="rounded border-gray-300"
                                checked={selectedCaseStudyIds.includes(cs.id)}
                                onChange={(e) => {
                                  if (e.target.checked) setSelectedCaseStudyIds([...selectedCaseStudyIds, cs.id]);
                                  else setSelectedCaseStudyIds(selectedCaseStudyIds.filter(id => id !== cs.id));
                                }}
                              />
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                {cs.thumbnail_url ? (
                                  <img src={cs.thumbnail_url} alt="" className="w-12 h-12 rounded object-cover border" />
                                ) : (
                                  <div className="w-12 h-12 rounded bg-gray-100 flex items-center justify-center text-gray-400">📊</div>
                                )}
                                <div>
                                  <p className="font-medium text-gray-900">{cs.title}</p>
                                  <p className="text-xs text-gray-500">{cs.client_name} • {cs.industry}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-sm text-gray-900">
                              {cs.author_name || 'N/A'}
                            </td>
                            <td className="px-4 py-4 text-xs text-gray-500">
                              <div>Budget: Rs. {cs.budget || 'N/A'}</div>
                              <div>Duration: {cs.duration || 'N/A'}</div>
                            </td>
                            <td className="px-4 py-4">
                              <Badge className={`${cs.status === 'PUBLISHED' ? 'bg-success-100 text-success-800' : 'bg-gray-100 text-gray-800'} capitalize`}>
                                {cs.status.toLowerCase()}
                              </Badge>
                            </td>
                            <td className="px-4 py-4 text-right">
                              <Button aria-label="Edit"
                                variant="ghost"
                                size="sm"
                                className="text-brand-600 hover:text-brand-700 mr-2"
                                onClick={() => {
                                  setIsCaseStudyEditMode(true);
                                  setSelectedCaseStudyData({
                                    id: cs.id,
                                    title: cs.title,
                                    clientName: cs.client_name,
                                    clientIndustry: cs.industry,
                                    employeeCount: cs.employee_count?.toString() || '',
                                    duration: cs.duration || '',
                                    budget: cs.budget?.toString() || '',
                                    publishDate: cs.published_at ? cs.published_at.split('T')[0] : '',
                                    status: cs.status.toLowerCase(),
                                    authorName: cs.author_name || '',
                                    positionTitle: cs.position || '',
                                    featuredCaseStudy: cs.is_featured,
                                    challenge: cs.challenge,
                                    solution: cs.solution,
                                    result: cs.result,
                                    implementationProcess: cs.implementation_process || '',
                                    implementationDetails: cs.implementation_details || '',
                                    outstandingResults: cs.highlights?.join('\n') || '',
                                    metaDescription: cs.meta_description || '',
                                    desktopBanner: null,
                                    mobileBanner: null,
                                    thumbnail: null,
                                  });
                                  setIsCaseStudyModalOpen(true);
                                }}
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button aria-label="Delete"
                                variant="ghost"
                                size="sm"
                                className="text-brand-600 hover:text-brand-700"
                                onClick={() => handleDeleteItem(cs.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState title="No case studies found" description="Add a client success story, or adjust the search and filters." />
                )}
              </div>
            )}

            {/* Catalogues tab */}
            {activeTab === 'catalogue' && (
              <div className="bg-white rounded-lg border">
                <div className="p-4 border-b flex justify-between items-center">
                  <h3 className="font-semibold text-gray-900">Catalogues ({catalogues.length})</h3>
                  {selectedCatalogueIds.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-700 mr-2">{selectedCatalogueIds.length} selected</span>
                      <Button size="sm" variant="outline" className="text-destructive hover:bg-destructive/10 border-destructive/30" onClick={handleBulkDeleteCatalogues}>
                        <Trash2 className="w-4 h-4 mr-1" /> Delete
                      </Button>
                      <Button size="sm" variant="outline" className="text-success-600 hover:bg-success-50 border-success-200" onClick={() => handleBulkStatusCatalogues('published')}>
                        Publish
                      </Button>
                      <Button size="sm" variant="outline" className="text-gray-600 hover:bg-gray-50 border-gray-200" onClick={() => handleBulkStatusCatalogues('draft')}>
                        Draft
                      </Button>
                    </div>
                  )}
                </div>
                {catalogues.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-4 py-3 text-left w-12">
                            <input
                              type="checkbox"
                              className="rounded border-gray-300"
                              checked={selectedCatalogueIds.length === catalogues.length && catalogues.length > 0}
                              onChange={(e) => {
                                if (e.target.checked) setSelectedCatalogueIds(catalogues.map(c => c.id));
                                else setSelectedCatalogueIds([]);
                              }}
                            />
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Catalogue Info</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Price / Pages</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">File Url</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                          <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {catalogues.map((cat) => (
                          <tr key={cat.id} className="hover:bg-gray-50">
                            <td className="px-4 py-4">
                              <input
                                type="checkbox"
                                className="rounded border-gray-300"
                                checked={selectedCatalogueIds.includes(cat.id)}
                                onChange={(e) => {
                                  if (e.target.checked) setSelectedCatalogueIds([...selectedCatalogueIds, cat.id]);
                                  else setSelectedCatalogueIds(selectedCatalogueIds.filter(id => id !== cat.id));
                                }}
                              />
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-3">
                                {cat.thumbnail_url ? (
                                  <img src={cat.thumbnail_url} alt="" className="w-12 h-12 rounded object-cover border" />
                                ) : (
                                  <div className="w-12 h-12 rounded bg-gray-100 flex items-center justify-center text-gray-400">📖</div>
                                )}
                                <div>
                                  <p className="font-medium text-gray-900">{cat.title}</p>
                                  <p className="text-xs text-gray-500">Category ID: {cat.category_id}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-xs text-gray-500">
                              <div>Price: {cat.price_range || 'N/A'}</div>
                              <div>Pages: {cat.pages}</div>
                            </td>
                            <td className="px-4 py-4 text-xs text-brand-600 truncate max-w-[200px]">
                              {cat.file_url ? (
                                <a href={cat.file_url} target="_blank" rel="noreferrer" className="hover:underline flex items-center gap-1">
                                  <Download className="w-3.5 h-3.5" /> PDF Document
                                </a>
                              ) : (
                                <span className="text-gray-400">No PDF</span>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              <Badge className={`${cat.status === 'PUBLISHED' ? 'bg-success-100 text-success-800' : 'bg-gray-100 text-gray-800'} capitalize`}>
                                {cat.status.toLowerCase()}
                              </Badge>
                            </td>
                            <td className="px-4 py-4 text-right">
                              <Button aria-label="Edit"
                                variant="ghost"
                                size="sm"
                                className="text-brand-600 hover:text-brand-700 mr-2"
                                onClick={() => {
                                  setIsCatalogueEditMode(true);
                                  setSelectedCatalogueData({
                                    id: cat.id,
                                    title: cat.title,
                                    category: cat.category?.id?.toString() || '',
                                    description: cat.description || '',
                                    themeIds: cat.themes ? cat.themes.map((t: any) => t.id) : [],
                                    productCount: cat.product_count || 0,
                                    priceRange: cat.price_range || '',
                                    pages: cat.pages || 0,
                                    publishDate: cat.published_at ? cat.published_at.split('T')[0] : '',
                                    status: cat.status.toLowerCase(),
                                    featuredCatalogue: cat.is_featured,
                                    metaDescription: cat.meta_description || '',
                                    catalogueFile: null,
                                    thumbnail: null,
                                    fileUrl: cat.file_url || null,
                                    thumbnailUrl: cat.thumbnail_url || null,
                                  });
                                  setIsCatalogueModalOpen(true);
                                }}
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button aria-label="Delete"
                                variant="ghost"
                                size="sm"
                                className="text-brand-600 hover:text-brand-700"
                                onClick={() => handleDeleteItem(cat.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState title="No catalogues found" description="Upload a catalogue PDF for customers to download, or adjust the search and filters." />
                )}
              </div>
            )}

            {/* Banners Tab content */}
            {activeTab === 'banners' && (
              <div className="bg-white rounded-lg border">
                <div className="p-4 border-b flex justify-between items-center">
                  <h3 className="font-semibold text-gray-900">Banners ({banners.length})</h3>
                </div>
                {banners.length > 0 ? (
                  <div className="space-y-4 p-4">
                    {banners.filter(banner => {
                      const matchesSearch = banner.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                                            (banner.description && banner.description.toLowerCase().includes(searchQuery.toLowerCase()));
                      const matchesTarget = targetPageFilter === 'all' || banner.target_page.toLowerCase() === targetPageFilter.toLowerCase();
                      let matchesStatus = true;
                      if (statusFilter === 'published') matchesStatus = banner.is_active; // published acts as active
                      else if (statusFilter === 'draft') matchesStatus = !banner.is_active; // draft acts as inactive
                      return matchesSearch && matchesTarget && matchesStatus;
                    }).map((banner) => (
                      <div key={banner.id} className="flex flex-col sm:flex-row border rounded-xl bg-white shadow-sm overflow-hidden p-4 gap-6">
                        {/* Left Side: Image */}
                        <div className="w-full sm:w-48 h-32 flex-shrink-0 bg-gray-100 rounded-lg overflow-hidden border">
                          {banner.desktop_image_url ? (
                            <img src={banner.desktop_image_url} alt={banner.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">No Image</div>
                          )}
                        </div>

                        {/* Right Side: Content */}
                        <div className="flex-1 flex flex-col justify-between">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="text-lg font-semibold text-gray-900">{banner.title}</h4>
                              <div className="flex items-center gap-3 mt-2">
                                <span className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                                  banner.is_active 
                                    ? 'bg-success-100 text-success-800' 
                                    : 'bg-gray-100 text-gray-800'
                                }`}>
                                  {banner.is_active ? 'Active' : 'Inactive'}
                                </span>
                                <Badge variant="outline" className="capitalize text-gray-700 bg-white shadow-sm">
                                  {bannerTargetLabel(banner.target_page)}
                                </Badge>
                                <span className="text-sm text-gray-500">Position: {banner.position || 1}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="flex items-center gap-2"
                                onClick={() => {
                                  if (banner.redirect_url) window.open(banner.redirect_url, '_blank');
                                  else if (banner.desktop_image_url) window.open(banner.desktop_image_url, '_blank');
                                }}
                              >
                                <Eye className="w-4 h-4" />
                                <span>Preview</span>
                              </Button>
                              <Button aria-label="Edit"
                                variant="outline"
                                size="icon"
                                className="text-gray-600 hover:text-brand-600"
                                onClick={() => {
                                  setIsBannerEditMode(true);
                                  setSelectedBannerData({
                                    id: banner.id,
                                    title: banner.title,
                                    targetPage: banner.target_page,
                                    description: banner.description || '',
                                    metaDescription: banner.meta_description || '',
                                    triggerLink: banner.redirect_url || '',
                                    status: banner.status,
                                    isActive: banner.is_active,
                                    alwaysActive: banner.always_active,
                                    startDate: banner.start_date ? banner.start_date.split('T')[0] : '',
                                    endDate: banner.end_date ? banner.end_date.split('T')[0] : '',
                                    desktopImageUrl: banner.desktop_image_url,
                                    mobileImageUrl: banner.mobile_image_url,
                                  });
                                  setIsBannerModalOpen(true);
                                }}
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button aria-label="Delete"
                                variant="outline"
                                size="icon"
                                className="text-brand-600 hover:bg-brand-50 hover:text-brand-600 border-brand-100"
                                onClick={() => handleDeleteItem(banner.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>

                          {banner.description && (
                            <p className="text-gray-600 text-sm mt-3">{banner.description}</p>
                          )}

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-gray-100">
                            <div>
                              <div className="text-xs text-gray-500 mb-1">Target Link</div>
                              <div className="text-sm font-medium text-gray-800 truncate" title={banner.redirect_url || 'N/A'}>
                                {banner.redirect_url || 'N/A'}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-gray-500 mb-1">Schedule</div>
                              <div className="text-sm font-medium text-gray-800 truncate" title={banner.always_active ? 'Always Active' : `${banner.start_date ? new Date(banner.start_date).toLocaleDateString() : 'N/A'} - ${banner.end_date ? new Date(banner.end_date).toLocaleDateString() : 'N/A'}`}>
                                {banner.always_active ? 'Always Active' : (
                                  `${banner.start_date ? new Date(banner.start_date).toLocaleDateString() : 'N/A'} - ${banner.end_date ? new Date(banner.end_date).toLocaleDateString() : 'N/A'}`
                                )}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-gray-500 mb-1">Clicks</div>
                              <div className="text-sm font-medium text-gray-800">
                                {banner.clicks !== undefined ? banner.clicks.toLocaleString() : '0'}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs text-gray-500 mb-1">Impressions</div>
                              <div className="text-sm font-medium text-gray-800">
                                {banner.impressions !== undefined ? banner.impressions.toLocaleString() : '0'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState title="No banners found" description="Create a banner to highlight offers on the storefront, or adjust the filters." />
                )}
              </div>
            )}
          </>
        )}
      </div>

      <AddBlogModal
        open={isBlogModalOpen}
        onClose={() => setIsBlogModalOpen(false)}
        onSuccess={loadData}
        isEdit={isBlogEditMode}
        initialData={selectedBlogData}
      />

      <AddCaseStudyModal
        open={isCaseStudyModalOpen}
        onClose={() => setIsCaseStudyModalOpen(false)}
        onSave={handleSaveCaseStudy}
        isEdit={isCaseStudyEditMode}
        initialData={selectedCaseStudyData}
      />

      <AddCatalogueModal
        open={isCatalogueModalOpen}
        onClose={() => setIsCatalogueModalOpen(false)}
        onSave={handleSaveCatalogue}
        isEdit={isCatalogueEditMode}
        initialData={selectedCatalogueData}
        themesList={themesList}
        categories={catalogueCategories}
        onCategoryAdded={(newCat) => {
          setCatalogueCategories([...catalogueCategories, newCat]);
        }}
      />

      <AddBannerModal
        open={isBannerModalOpen}
        onClose={() => setIsBannerModalOpen(false)}
        onSuccess={loadData}
        isEdit={isBannerEditMode}
        initialData={selectedBannerData}
      />
    </AdminLayout>
  );
};

export default ContentManagementPage;
