import { CategoryData } from '../types/Filter';

export const FILTER_CATEGORIES: CategoryData[] = [
  {
    id: 'apparels',
    name: 'Apparels',
    subcategories: ['Shirts', 'T-Shirts', 'Blazers', 'Jackets', 'Trousers', 'Uniforms'],
    brands: ['Brand A', 'Brand B', 'Brand C', 'Brand D'],
   
    genders: ['Male', 'Female', 'Unisex'],
    colors: ['Black', 'White', 'Blue', 'Red', 'Gray', 'Navy', 'Brown'],
  },
  {
    id: 'electronics',
    name: 'Electronics',
    subcategories: ['Laptops', 'Tablets', 'Power Banks', 'Speakers', 'Headphones', 'Accessories'],
    brands: ['Brand A', 'Brand B', 'Brand C', 'TechCorp', 'ElectroMax'],
   
    genders: ['Male', 'Female', 'Unisex'],
    colors: ['Black', 'White', 'Silver', 'Gold', 'Blue'],
  },
  {
    id: 'bags',
    name: 'Bags',
    comingSoon: false,
  },
  {
    id: 'drinkware',
    name: 'Drinkware', 
    comingSoon: false,
  },
  {
    id: 'welcome-kits',  
    name: 'Welcome Kits',
    comingSoon: false,
  },
];