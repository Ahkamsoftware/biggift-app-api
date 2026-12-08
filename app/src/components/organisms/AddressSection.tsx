import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../../lib/store';
import { fetchAddresses, addAddress, updateAddress, deleteAddress } from '../../lib/features/addressSlice';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Checkbox } from '../ui/checkbox';
import { detectCurrentAddress, LocationError, osmEmbedUrl } from '../../utils/geolocation';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import AddressList from '../molecules/AddressList';
import { Address } from '../../types/Profile';
import { Loader2, LocateFixed, Plus } from 'lucide-react';
import { Textarea } from '../ui/textarea';
import { ConfirmationDialog } from '../ui/ConfirmationDialog';

const AddressSection: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { addresses, loading } = useSelector((state: RootState) => state.address);
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [addressToDelete, setAddressToDelete] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [pin, setPin] = useState<{ lat: number; lon: number } | null>(null);

  // Fill the form from the device location; every field stays editable
  const handleUseLocation = async () => {
    setLocating(true);
    setLocationError('');
    try {
      const found = await detectCurrentAddress();
      setPin({ lat: found.lat, lon: found.lon });
      setFormData(prev => ({
        ...prev,
        address: found.line1 || prev.address,
        city: found.city || prev.city,
        state: found.state || prev.state,
        pincode: found.pincode || prev.pincode,
      }));
    } catch (err) {
      setLocationError(err instanceof LocationError ? err.message : 'Could not get your location. Please enter the address manually.');
    } finally {
      setLocating(false);
    }
  };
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
    setPin(null);
    setLocationError('');
  };

  const handleEdit = (address: Address) => {
    setEditingAddress(address);
    setPin(null);
    setLocationError('');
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
            <DialogContent layout="sections" className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold text-gray-900">
                  {editingAddress ? 'Edit Address' : 'Add Address'}
                </DialogTitle>
                <DialogDescription>
                  Use your current location or type the address yourself.
                </DialogDescription>
              </DialogHeader>

              <DialogBody className="space-y-4">
                {/* Live location */}
                <div className="rounded-xl border border-dashed border-brand-600/40 bg-brand-50/50 p-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleUseLocation}
                    disabled={locating}
                    className="w-full gap-2 border-brand-600/40 bg-white text-brand-600 hover:bg-brand-600 hover:text-white"
                  >
                    {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
                    {locating ? 'Finding your location…' : 'Use my current location'}
                  </Button>
                  {locationError && <p className="mt-2 text-xs text-destructive">{locationError}</p>}
                  {pin && (
                    <div className="mt-3 overflow-hidden rounded-lg border border-white shadow-sm">
                      <iframe
                        title="Selected location on map"
                        src={osmEmbedUrl(pin.lat, pin.lon)}
                        className="h-36 w-full"
                        loading="lazy"
                      />
                      <p className="bg-white px-3 py-1.5 text-[11px] text-gray-500">
                        Filled from your location. Check the details below and edit anything that's off.
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="type">Address type</Label>
                    <Select value={formData.type} onValueChange={(value) => handleInputChange('type', value)}>
                      <SelectTrigger id="type" className="w-full">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Home">Home</SelectItem>
                        <SelectItem value="Office">Office</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Contact name</Label>
                    <Input id="name" value={formData.name} onChange={(e) => handleInputChange('name', e.target.value)} placeholder="Who receives the delivery" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Phone number</Label>
                    <Input id="phone" type="tel" value={formData.phone} onChange={(e) => handleInputChange('phone', e.target.value)} placeholder="10-digit mobile number" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pincode">Pincode</Label>
                    <Input id="pincode" inputMode="numeric" maxLength={6} value={formData.pincode} onChange={(e) => handleInputChange('pincode', e.target.value)} placeholder="6-digit pincode" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="address">Address</Label>
                  <Textarea id="address" value={formData.address} onChange={(e) => handleInputChange('address', e.target.value)} placeholder="House / flat no., building, street, area" className="min-h-[80px]" />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="city">City / District / Town</Label>
                    <Input id="city" value={formData.city} onChange={(e) => handleInputChange('city', e.target.value)} placeholder="City" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="state">State</Label>
                    <Input id="state" value={formData.state} onChange={(e) => handleInputChange('state', e.target.value)} placeholder="State" />
                  </div>
                </div>

                <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm font-medium text-gray-700">
                  <Checkbox checked={formData.isDefault} onCheckedChange={(checked) => handleInputChange('isDefault', checked === true)} />
                  Make this my default address
                </label>
              </DialogBody>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" className="bg-brand-600 px-6 text-white hover:bg-brand-700" onClick={handleSubmit} disabled={loading}>
                  {editingAddress ? 'Update address' : 'Save address'}
                </Button>
              </DialogFooter>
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