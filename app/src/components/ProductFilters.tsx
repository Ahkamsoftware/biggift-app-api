
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Filter } from "lucide-react";

interface Category {
  id: string;
  label: string;
}

interface Filters {
  priceMin: string;
  priceMax: string;
  categories: string[];
  sortBy: string;
}

interface ProductFiltersProps {
  filters: Filters;
  setFilters: (filters: Filters) => void;
  categories: Category[];
}

const ProductFilters = ({ filters, setFilters, categories }: ProductFiltersProps) => {
  const handleCategoryChange = (categoryId: string, checked: boolean) => {
    if (checked) {
      setFilters({
        ...filters,
        categories: [...filters.categories, categoryId]
      });
    } else {
      setFilters({
        ...filters,
        categories: filters.categories.filter(id => id !== categoryId)
      });
    }
  };

  const clearFilters = () => {
    setFilters({
      priceMin: "",
      priceMax: "",
      categories: [],
      sortBy: "default"
    });
  };

  return (
    <div className="space-y-6">
      <Button 
        variant="outline" 
        onClick={clearFilters}
        className="w-full"
      >
        <Filter className="h-4 w-4 mr-2" />
        Clear Filter
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">PRICE</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Min - 100"
              value={filters.priceMin}
              onChange={(e) => setFilters({...filters, priceMin: e.target.value})}
            />
            <Input
              placeholder="Max - 5000"
              value={filters.priceMax}
              onChange={(e) => setFilters({...filters, priceMax: e.target.value})}
            />
          </div>
          <Button variant="outline" size="sm" className="w-full">
            Search
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">CATEGORY</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {categories.map((category) => (
            <div key={category.id} className="flex items-center space-x-2">
              <Checkbox
                id={category.id}
                checked={filters.categories.includes(category.id)}
                onCheckedChange={(checked) => 
                  handleCategoryChange(category.id, checked as boolean)
                }
              />
              <label 
                htmlFor={category.id} 
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                {category.label}
              </label>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductFilters;
