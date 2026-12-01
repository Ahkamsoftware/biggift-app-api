import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../../lib/store';
import { fetchAddresses, addAddress, updateAddress, deleteAddress } from '../../lib/features/addressSlice';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import AddressList from '../molecules/AddressList';
import { Address } from '../../types/Profile';
import { Plus } from 'lucide-react';
import { Textarea } from '../ui/textarea';
import { ConfirmationDialog } from '../ui/ConfirmationDialog';

const AddressSection: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { addresses, loading } = useSelector((state: RootState) => state.address);
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [addressToDelete, setAddressToDelete] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    type: 'Office' as 'Office' | 'Home',
    name: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    phone: '',
    isDefault: false,
  });

  useEffect(() => {
    dispatch(fetchAddresses());
  }, [dispatch]);

  const resetForm = () => {
    setFormData({
      type: 'Office',
      name: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      phone: '',
      isDefault: false,
    });
    setEditingAddress(null);
  };

  const handleEdit = (address: Address) => {
    setEditingAddress(address);
    setFormData({
      type: address.type,
      name: address.name,
      address: address.address,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      phone: address.phone,
      isDefault: address.isDefault,
    });
    setIsDialogOpen(true);
  };

  const handleDeleteClick = (id: number) => {
    setAddressToDelete(id);
  };

  const confirmDelete = () => {
    if (addressToDelete !== null) {
      dispatch(deleteAddress(addressToDelete));
      setAddressToDelete(null);
    }
  };

  const handleSubmit = () => {
    if (editingAddress) {
      dispatch(updateAddress({ id: editingAddress.id, address: formData }));
    } else {
      dispatch(addAddress(formData));
    }
    setIsDialogOpen(false);
    resetForm();
  };

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle className="text-xl font-semibold text-gray-900">Saved Addresses</CardTitle>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2 bg-primary" onClick={resetForm}>
                <Plus className="h-4 w-4" />
                Add Address
              </Button>
            </DialogTrigger>
       <DialogContent className="max-w-lg w-full rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
  <DialogHeader>
    <DialogTitle className="text-lg font-bold text-gray-900">
      {editingAddress ? "Edit Address" : "Add Address"}
    </DialogTitle>
    <p className="text-sm text-gray-500">
      Create a new address with complete details for easy shipping.
    </p>
  </DialogHeader>

  <div className="space-y-4 mt-2">
    {/* Address Type */}
    <div className="space-y-1">
      <Label htmlFor="type" className="text-sm font-medium">
        Address type
      </Label>
      <Select
        value={formData.type}
        onValueChange={(value) => handleInputChange("type", value)}
      >
        <SelectTrigger className="w-full bg-gray-50">
          <SelectValue placeholder="Select Address Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="Home">Home</SelectItem>
          <SelectItem value="Office">Office</SelectItem>
          <SelectItem value="Custom">Custom</SelectItem>
        </SelectContent>
      </Select>
    </div>

    {/* Custom Name */}
    <div className="space-y-1">
      <Label htmlFor="name" className="text-sm font-medium">
        Custom Name
      </Label>
      <Input
        id="name"
        value={formData.name}
        onChange={(e) => handleInputChange("name", e.target.value)}
        placeholder="Enter Custom Name"
        className="bg-gray-50"
      />
    </div>

    {/* Phone + Pincode (responsive grid) */}
  
      <div className="space-y-1">
        <Label htmlFor="phone" className="text-sm font-medium">
          Phone Number
        </Label>
        <Input
          id="phone"
          value={formData.phone}
          onChange={(e) => handleInputChange("phone", e.target.value)}
          placeholder="Enter Phone Number"
          className="bg-gray-50"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="pincode" className="text-sm font-medium">
          Pincode
        </Label>
        <Input
          id="pincode"
          value={formData.pincode}
          onChange={(e) => handleInputChange("pincode", e.target.value)}
          placeholder="Enter Pincode"
          className="bg-gray-50"
        />
      </div>
    

    {/* Address */}
    <div className="space-y-1">
      <Label htmlFor="address" className="text-sm font-medium">
        Address
      </Label>
      <Textarea
        id="address"
        value={formData.address}
        onChange={(e) => handleInputChange("address", e.target.value)}
        placeholder="Enter Address"
        className="bg-gray-50 min-h-[80px]"
      />
    </div>

    {/* City + State (responsive grid) */}
   
      <div className="space-y-1">
        <Label htmlFor="city" className="text-sm font-medium">
          City/District/Town
        </Label>
        <Input
          id="city"
          value={formData.city}
          onChange={(e) => handleInputChange("city", e.target.value)}
          placeholder="Enter City/District/Town"
          className="bg-gray-50"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="state" className="text-sm font-medium">
          State
        </Label>
        <Input
          id="state"
          value={formData.state}
          onChange={(e) => handleInputChange("state", e.target.value)}
          placeholder="Enter State"
          className="bg-gray-50"
        />
      </div>
 

    {/* Mark as Default */}
    <div className="space-y-1">
      <Label htmlFor="default" className="text-sm font-medium">
        Mark as Default
      </Label>
      <Select
        value={formData.isDefault ? "Yes" : "No"}
        onValueChange={(value) =>
          handleInputChange("isDefault", value === "Yes")
        }
      >
        <SelectTrigger className="w-full bg-gray-50">
          <SelectValue placeholder="Yes / No" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="Yes">Yes</SelectItem>
          <SelectItem value="No">No</SelectItem>
        </SelectContent>
      </Select>
    </div>

    {/* Save Button */}
    <div className="flex justify-end pt-4">
      <Button
        className="bg-red-600 hover:bg-red-700 text-white px-6"
        onClick={handleSubmit}
        disabled={loading}
      >
        Save Address
      </Button>
    </div>
  </div>
</DialogContent>


            {/* <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingAddress ? 'Edit Address' : 'Add New Address'}
                </DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Address Type</Label>
                  <Select 
                    value={formData.type} 
                    onValueChange={(value) => handleInputChange('type', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Office">Office</SelectItem>
                      <SelectItem value="Home">Home</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="name">Contact Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="Enter contact name"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    placeholder="Enter full address"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => handleInputChange('city', e.target.value)}
                      placeholder="City"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input
                      id="state"
                      value={formData.state}
                      onChange={(e) => handleInputChange('state', e.target.value)}
                      placeholder="State"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label htmlFor="pincode">Pincode</Label>
                    <Input
                      id="pincode"
                      value={formData.pincode}
                      onChange={(e) => handleInputChange('pincode', e.target.value)}
                      placeholder="Pincode"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      placeholder="Phone number"
                    />
                  </div>
                </div>
                
                <div className="flex justify-end gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleSubmit} disabled={loading}>
                    {editingAddress ? 'Update' : 'Add'} Address
                  </Button>
                </div>
              </div>
            </DialogContent> */}
          </Dialog>
        </div>
      </CardHeader>
      
      <CardContent>
        <AddressList 
          addresses={addresses}
          onEdit={handleEdit}
          onDelete={handleDeleteClick}
        />
      </CardContent>

      <ConfirmationDialog
        isOpen={addressToDelete !== null}
        onClose={() => setAddressToDelete(null)}
        onConfirm={confirmDelete}
        title="Are you sure?"
        description="Are you sure you want to delete this address? This action cannot be undone."
      />
    </Card>
  );
};

export default AddressSection;