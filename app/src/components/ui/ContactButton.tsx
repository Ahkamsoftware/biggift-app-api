import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { Button } from './button';
import { Card, CardContent, CardHeader, CardTitle } from './card';

export const ContactButton: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-6 left-6 z-50">
      {isOpen && (
        <Card className="mb-4 w-72 shadow-lg">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">Contact Us</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsOpen(false)}
                className="h-6 w-6 p-0"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <p>Need help with your order or customization?</p>
            <div className="space-y-1">
              <p><strong>Phone:</strong> +91 1234567890</p>
              <p><strong>Email:</strong> support@corporategifts.com</p>
            </div>
          </CardContent>
        </Card>
      )}
      
      <Button
        onClick={() => setIsOpen(!isOpen)}
        className="rounded-full h-12 w-12 p-0 bg-corporate-red hover:bg-corporate-red-dark text-white shadow-lg"
        size="icon"
      >
        <MessageCircle className="h-5 w-5" />
      </Button>
    </div>
  );
};