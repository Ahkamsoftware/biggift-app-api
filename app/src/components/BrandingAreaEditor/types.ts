export interface BrandingArea {
  id?: number;
  name: string;
  reference_image_id: number;
  x_coordinate: number;
  y_coordinate: number;
  width: number;
  height: number;
  customization_price: number;
}

export interface ImageDimensions {
  naturalWidth: number;
  naturalHeight: number;
  displayedWidth: number;
  displayedHeight: number;
}
