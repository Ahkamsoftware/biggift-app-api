
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

interface CartSummaryProps {
  totalPrice: number;
  onDownloadPDF: () => void;
  onClearCart: () => void;
  onCheckout: () => void;
}

const CartSummary = ({ totalPrice, onDownloadPDF, onClearCart, onCheckout }: CartSummaryProps) => {
  return (
    <div className="border-t pt-4 space-y-4">
      <div className="flex justify-between items-center text-lg font-bold">
        <span>Total: ₹ {totalPrice.toFixed(2)}</span>
      </div>
      <div className="space-y-2">
        <Button
          gift="ribbon"
          className="w-full bg-success-600 hover:bg-success-700"
          onClick={onCheckout}
        >
          Proceed to Checkout
        </Button>
        <Button 
          variant="outline" 
          className="w-full"
          onClick={onDownloadPDF}
        >
          <Download className="h-4 w-4 mr-2" />
          Download PDF
        </Button>
        <Button 
          variant="outline" 
          className="w-full"
          onClick={onClearCart}
        >
          Clear Cart
        </Button>
      </div>
    </div>
  );
};

export default CartSummary;
