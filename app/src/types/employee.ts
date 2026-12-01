// types/employee.ts
export interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  status: 'Active' | 'Inactive';
  voucherBalance: number;
  voucherTotal: number;
  used: number;
  total: number;
  date: string;
}
