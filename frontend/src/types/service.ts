export type ServiceMode = 'PICKUP' | 'DROP_OFF';

export type RepairStatus =
  | 'RECEIVED'
  | 'DIAGNOSING'
  | 'WAITING_PARTS'
  | 'REPAIRING'
  | 'READY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface ServiceBookingPayload {
  customer_name: string;
  customer_phone: string;
  device_type: string;
  brand_model: string;
  issue_description: string;
  service_mode: ServiceMode;
  pickup_address?: string;
  pincode?: string;
}

export interface ServiceTicket {
  ticket_code: string;
  customer_name: string;
  customer_phone: string;
  device_type: string;
  brand_model: string;
  issue_description: string;
  service_mode: ServiceMode;
  pickup_address: string | null;
  pincode: string | null;
  status: RepairStatus;
  estimated_cost: number | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}
