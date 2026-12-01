
import { z } from "zod";

export const productFormSchema = z.object({
  name: z.string()
    .min(1, "Product name is required")
    .max(100, "Product name must be less than 100 characters")
    .regex(/^[a-zA-Z0-9\s\-_.,()&]+$/, "Product name contains invalid characters"),
  
  price: z.number()
    .min(0.01, "Price must be greater than 0")
    .max(999999, "Price is too high"),
  
  categories: z.array(z.string())
    .min(1, "At least one category is required")
    .max(5, "Too many categories selected"),
  
  description: z.string()
    .min(10, "Description must be at least 10 characters")
    .max(500, "Description must be less than 500 characters"),
  
  image: z.string()
    .url("Please enter a valid image URL")
    .optional()
    .or(z.literal("")),
  
  stock: z.number()
    .min(0, "Stock cannot be negative")
    .max(99999, "Stock value is too high")
});

export type ProductFormData = z.infer<typeof productFormSchema>;
