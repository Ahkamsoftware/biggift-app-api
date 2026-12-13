export interface BrandingArea {
  id?: number;
  name: string;
  reference_image_id: number;
  x_coordinate: number;
  y_coordinate: number;
  width: number;
  height: number;
  customization_price: number;
  /** Perspective corners TL, TR, BR, BL in reference-image px (null = use the rectangle) */
  corners?: number[][] | null;
  surface?: 'flat' | 'cylinder' | 'fabric' | null;
  curvature?: number | null;
  print_method?: 'print' | 'embroidery' | 'engrave' | 'emboss' | null;
}

export interface ImageDimensions {
  naturalWidth: number;
  naturalHeight: number;
  displayedWidth: number;
  displayedHeight: number;
}
