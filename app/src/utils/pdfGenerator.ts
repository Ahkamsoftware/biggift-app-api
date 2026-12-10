
import jsPDF from 'jspdf';
import { sanitizeHtml } from "@/utils/sanitize";
import { brandConfig } from "@/config/brandConfig";
/** A cart line as printed on the quote PDF. */
export interface CartItem {
  id: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

export const generateCartPDF = (
  cartItems: CartItem[], 
  getTotalItems: () => number, 
  getTotalPrice: () => number
) => {
  try {
    const pdf = new jsPDF();
    
    // Add logo placeholder (you can replace this with actual logo)
    pdf.setFillColor(59, 130, 246); // Blue color
    pdf.rect(20, 15, 30, 20, 'F'); // Logo placeholder rectangle
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(12);
    pdf.text('LOGO', 30, 28);
    
    // Reset text color
    pdf.setTextColor(0, 0, 0);
    
    // Add company header information
    pdf.setFontSize(20);
    pdf.setFont(undefined, 'bold');
    pdf.text(brandConfig.appName, 60, 25);
    
    pdf.setFontSize(10);
    pdf.setFont(undefined, 'normal');
    pdf.text('Premium Corporate Gifting Solutions', 60, 32);
    
    // Company details in a box
    pdf.setDrawColor(200, 200, 200);
    pdf.rect(20, 45, 170, 25);
    
    pdf.setFontSize(9);
    const { addressLines, phones, emails } = brandConfig.contact;
    pdf.text(`Address: ${addressLines.slice(0, -1).join(', ')}`, 25, 52);
    pdf.text(addressLines[addressLines.length - 1], 25, 58);
    pdf.text(`Phone: ${phones[0]}  |  Email: ${emails[0]}`, 25, 64);
    
    // Add a decorative line
    pdf.setDrawColor(59, 130, 246);
    pdf.setLineWidth(2);
    pdf.line(20, 78, 190, 78);
    
    // Add invoice header
    pdf.setFontSize(24);
    pdf.setFont(undefined, 'bold');
    pdf.setTextColor(59, 130, 246);
    pdf.text('SHOPPING CART', 20, 95);
    
    // Reset text color
    pdf.setTextColor(0, 0, 0);
    
    // Add date and cart info
    pdf.setFontSize(11);
    pdf.setFont(undefined, 'normal');
    pdf.text(`Date: ${new Date().toLocaleDateString()}`, 20, 105);
    pdf.text(`Total Items: ${getTotalItems()}`, 140, 105);
    
    let yPosition = 125;
    
    // Add table header with background
    pdf.setFillColor(240, 240, 240);
    pdf.rect(20, yPosition - 5, 170, 12, 'F');
    
    pdf.setFontSize(11);
    pdf.setFont(undefined, 'bold');
    pdf.text('Item', 25, yPosition);
    pdf.text('Price', 100, yPosition);
    pdf.text('Qty', 140, yPosition);
    pdf.text('Subtotal', 160, yPosition);
    
    // Add line under header
    yPosition += 5;
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(0.5);
    pdf.line(20, yPosition, 190, yPosition);
    yPosition += 10;
    
    // Add items in table format
    pdf.setFont(undefined, 'normal');
    cartItems.forEach((item, index) => {
      if (yPosition > 270) {
        pdf.addPage();
        yPosition = 30;
        
        // Repeat header on new page
        pdf.setFillColor(240, 240, 240);
        pdf.rect(20, yPosition - 5, 170, 12, 'F');
        pdf.setFont(undefined, 'bold');
        pdf.text('Item', 25, yPosition);
        pdf.text('Price', 100, yPosition);
        pdf.text('Qty', 140, yPosition);
        pdf.text('Subtotal', 160, yPosition);
        yPosition += 5;
        pdf.line(20, yPosition, 190, yPosition);
        yPosition += 10;
        pdf.setFont(undefined, 'normal');
      }
      
      // Add alternating row colors
      if (index % 2 === 0) {
        pdf.setFillColor(250, 250, 250);
        pdf.rect(20, yPosition - 5, 170, 12, 'F');
      }
      
      // Sanitize item name for PDF and truncate if too long
      const safeName = sanitizeHtml(item.name);
      const truncatedName = safeName.length > 25 ? safeName.substring(0, 25) + '...' : safeName;
      
      pdf.text(truncatedName, 25, yPosition);
      pdf.text(`₹${item.price.toFixed(2)}`, 100, yPosition);
      pdf.text(`${item.quantity}`, 140, yPosition);
      pdf.text(`₹${(item.price * item.quantity).toFixed(2)}`, 160, yPosition);
      yPosition += 15;
    });
    
    // Add final line
    yPosition += 5;
    pdf.setLineWidth(1);
    pdf.line(20, yPosition, 190, yPosition);
    yPosition += 15;
    
    // Add totals with background
    pdf.setFillColor(59, 130, 246);
    pdf.rect(20, yPosition - 5, 170, 15, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont(undefined, 'bold');
    pdf.setFontSize(12);
    pdf.text(`Total Items: ${getTotalItems()}`, 25, yPosition + 5);
    pdf.text(`Total Amount: ₹${getTotalPrice().toFixed(2)}`, 120, yPosition + 5);
    
    // Add footer
    yPosition += 25;
    pdf.setTextColor(0, 0, 0);
    pdf.setFont(undefined, 'normal');
    pdf.setFontSize(8);
    pdf.text(`Thank you for choosing ${brandConfig.appName}!`, 20, yPosition);
    pdf.text(`For any queries, please contact us at ${brandConfig.contact.emails[0]}`, 20, yPosition + 5);
    
    // Generate safe filename
    const timestamp = new Date().toISOString().slice(0, 10);
    pdf.save(`shopping-cart-${timestamp}.pdf`);
    
  } catch (error) {
    console.warn('Failed to generate PDF');
  }
};
