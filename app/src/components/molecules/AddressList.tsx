import { EmptyState } from "@/components/feedback/EmptyState";
import React from "react";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Edit, Trash2, Phone } from "lucide-react";
import { Address } from "../../types/Profile";

interface AddressListProps {
  addresses: Address[];
  onEdit: (address: Address) => void;
  onDelete: (id: number) => void;
}

const AddressList: React.FC<AddressListProps> = ({
  addresses,
  onEdit,
  onDelete,
}) => {
  if (addresses.length === 0) {
    return (
      <EmptyState
        title="No addresses saved yet"
        description="Add a delivery address and BIGGY will remember it for a faster checkout."
      />
    );
  }

  return (
    <div className="space-y-4">
      {addresses.map((address) => (
        <Card key={address.id} className="shadow-sm border rounded-xl">
          <CardContent className="p-4">
            {/* Header Row */}
            <div className="flex justify-between items-start mb-3">
              <div className="flex items-center gap-2">
                <Badge className="bg-primary text-white rounded-md">
                  {address.type}
                </Badge>
                {address.isDefault && (
                  <Badge variant="outline" className="rounded-md">
                    Default
                  </Badge>
                )}
              </div>
              <div className="flex gap-2">
                <Button aria-label="Edit"
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(address)}
                  className="h-8 w-8 p-0"
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button aria-label="Delete"
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(address.id)}
                  className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Address Content */}
            <div className="space-y-2">
              <h3 className="font-semibold text-gray-900">{address.name}</h3>
              <p className="text-sm text-muted-foreground">
                {address.address}, 
               
              
              </p>
               <p className="text-sm text-muted-foreground">
               
                {address.city}, {address.state} -{" "}
                {address.pincode}
              </p>
              
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default AddressList;
