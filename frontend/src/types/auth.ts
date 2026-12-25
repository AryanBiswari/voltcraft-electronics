export interface CustomerUser {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  is_phone_verified: boolean;
  created_at: string;
}

export type OtpPurpose = 'REGISTER' | 'RESET_PASSWORD';

export interface SendOtpResponse {
  success: true;
  message: string;
  expiresInMinutes: number;
  devOtp?: string;
}
