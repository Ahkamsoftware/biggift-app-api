import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Link } from 'react-router-dom';
import { apiService } from '../../api/api';
import { Palette, Trash2, Edit } from 'lucide-react';
import { useToast } from '../ui/use-toast';
import { DesignThumbnail } from './DesignThumbnail';

const SavedDesignsSection: React.FC = () => {
  const [designs, setDesigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchDesigns = async () => {
      try {
        const data = await apiService.getSavedDesigns();
        setDesigns(data);
      } catch (error) {
        console.error('Failed to fetch saved designs', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDesigns();
  }, []);

  const handleDelete = async (id: number) => {
    try {
      await apiService.deleteSavedDesign(id);
      setDesigns(prev => prev.filter(d => d.id !== id));
      toast({
        title: "Design Deleted",
        description: "Your saved design has been permanently removed.",
      });
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: "There was an error deleting your design. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold">My Saved Designs</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <div className="h-48 bg-muted rounded-t-lg"></div>
              <CardContent className="p-4 space-y-3">
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (designs.length === 0) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold">My Saved Designs</h2>
        <Card className="p-12 text-center border-dashed">
          <Palette className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">No designs saved yet</h3>
          <p className="text-muted-foreground mb-6">
            You haven't saved any customized product designs. Explore our products and start creating!
          </p>
          <Link to="/products">
            <Button className="bg-primary text-white hover:bg-corporate-red/90">
              Explore Products
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">My Saved Designs</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {designs.map(design => {
          const zonesCustomized = Object.keys(design.zones_data || {}).length;
          
          return (
            <Card key={design.id} className="overflow-hidden hover:shadow-md transition-shadow flex flex-col">
              <div className="h-56 bg-muted relative border-b">
                <DesignThumbnail design={design} />
                <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded text-xs font-medium text-primary">
                  {zonesCustomized} Zone{zonesCustomized !== 1 ? 's' : ''}
                </div>
              </div>
              <CardContent className="p-4 flex-1 flex flex-col">
                <div className="mb-4 flex-1">
                  <h3 className="font-semibold text-lg line-clamp-1">{design.product?.name || 'Custom Product'}</h3>
                  <div className="text-sm text-muted-foreground mt-1 flex justify-between">
                    <span className="flex items-center gap-1">
                      Color: 
                      <span className="inline-block w-3 h-3 rounded-full border border-border" style={{ backgroundColor: design.color_selection || '#ffffff' }}></span>
                    </span>
                    <span>{new Date(design.created_at).toLocaleDateString()}</span>
                  </div>
                  {design.customization_description && (
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-2 italic">
                      "{design.customization_description}"
                    </p>
                  )}
                </div>
                
                <div className="flex gap-2 mt-auto">
                  <Link 
                    to={`/products/${design.product_id}/customize`} 
                    state={{ savedDesign: design }}
                    className="flex-1"
                  >
                    <Button variant="outline" className="w-full border-primary text-primary hover:bg-primary/5">
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Design
                    </Button>
                  </Link>
                  <Button aria-label="Delete" 
                    variant="ghost" 
                    size="icon" 
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleDelete(design.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default SavedDesignsSection;
