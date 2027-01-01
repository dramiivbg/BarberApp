// Generated from docs/openapi.json. Keep this file aligned with the API contract.

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

export interface BarberResponse {
  id: number;
  userId: string;
  userEmail: string;
  userName: string;
  branchId: number;
  branchAddress: string;
  branchCity: string;
}

export interface BarberShopResponse {
  id: number;
  name: string;
  email: string;
  ownerId: string;
  ownerName: string | null;
  description: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
}

export interface BranchResponse {
  id: number;
  barberShopId: number;
  barberShopName: string;
  address: string;
  city: string;
  phoneNumber: string;
  isMainBranch: boolean;
  isActive: boolean;
}

export interface CommentResponse {
  id: number;
  content: string;
  rating: number;
  branchId: number;
  branchAddress: string;
  branchCity: string;
}

export interface ConfirmEmailRequest {
  userId: string;
  token: string;
}

export interface CreateAdminRequest {
  userName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
}

export interface CreateBarberRequest {
  userId: string;
  branchId: number;
}

export interface CreateBarberShopRequest {
  name: string;
  email: string;
  description: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
}

export interface CreateBranchRequest {
  barberShopId: number;
  address: string;
  city: string;
  phoneNumber: string;
  isMainBranch: boolean;
}

export interface CreateCommentRequest {
  content: string;
  rating: number;
  branchId: number;
}

export interface CreateCutRequest {
  name: string;
  description: string;
  price: number;
  branchId: number;
  imageUrl: string | null;
}

export interface CreateGovernmentRequest {
  adminId: string;
  branchId: number;
}

export interface CreateReservationRequest {
  barberId: number;
  cutId: number;
  branchId: number;
  reservationDate: string;
}

export interface CreateSubscriptionRequest {
  barberShopId: number;
  planId: number;
  startDate: string;
  endDate: string;
}

export interface CreateUserRequest {
  userName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
}

export interface CreateWorksHourRequest {
  branchId: number;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  breakStartTime: string | null;
  breakEndTime: string | null;
}

export interface CutResponse {
  id: number;
  name: string;
  description: string;
  price: number;
  branchId: number;
  branchAddress: string;
  branchCity: string;
  imageUrl: string | null;
}

export interface EmailConfirmationResponse {
  message: string;
}

export interface GovernmentResponse {
  id: number;
  adminId: string;
  adminEmail: string;
  branchId: number;
  branchAddress: string;
  branchCity: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface PagedBarberResponse {
  items: BarberResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
}

export interface PagedBarberShopResponse {
  items: BarberShopResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
}

export interface PagedBranchResponse {
  items: BranchResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
}

export interface NearbyBranchResponse {
  id: number;
  barberShopId: number;
  barberShopName: string;
  address: string;
  city: string;
  phoneNumber: string;
  isMainBranch: boolean;
  latitude: number;
  longitude: number;
  distanceKm: number;
}

export interface PagedCommentResponse {
  items: CommentResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
}

export interface PagedCutResponse {
  items: CutResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
}

export interface PagedGovernmentResponse {
  items: GovernmentResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
}

export interface PagedPlanResponse {
  items: PlanResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
}

export interface PagedReservationResponse {
  items: ReservationResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
}

export interface PagedResponseOfUserResponse {
  items: UserResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
}

export interface PagedSubscriptionResponse {
  items: SubscriptionResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
}

export interface PagedWorksHourResponse {
  items: WorksHourResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
}

export interface PlanResponse {
  id: number;
  name: string;
  description: string;
  price: number;
}

export interface ProblemDetails {
  type?: string | null;
  title?: string | null;
  status?: number | null;
  detail?: string | null;
  instance?: string | null;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface RegisterRequest {
  userName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
}

export interface ReservationResponse {
  id: number;
  barberId: number;
  cutId: number;
  cutName: string;
  branchId: number;
  branchAddress: string;
  branchCity: string;
  userId: string;
  isConfirmed: boolean;
  isCompleted: boolean;
  isCancelled: boolean;
  reservationDate: string;
}

export interface ResetPasswordRequest {
  userId: string;
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface SendPasswordResetRequest {
  email: string;
}

export interface SetBranchStatusRequest {
  isActive: boolean;
}

export interface SetSubscriptionStatusRequest {
  isActive: boolean;
}

export interface SetUserStatusRequest {
  isActive: boolean;
}

export interface SubscriptionResponse {
  id: number;
  barberShopId: number;
  barberShopName: string;
  planId: number;
  planName: string;
  planPrice: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface UpdateBarberRequest {
  userId: string;
  branchId: number;
}

export interface UpdateBarberShopRequest {
  name: string;
  email: string;
  description: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
}

export interface UpdateBranchRequest {
  barberShopId: number;
  address: string;
  city: string;
  phoneNumber: string;
  isMainBranch: boolean;
}

export interface UpdateCutRequest {
  name: string;
  description: string;
  price: number;
  branchId: number;
  imageUrl: string | null;
}

export interface UpdateGovernmentRequest {
  adminId: string;
  branchId: number;
}

export interface UpdateReservationRequest {
  barberId: number;
  cutId: number;
  branchId: number;
  reservationDate: string;
}

export interface UpdateSubscriptionRequest {
  planId: number;
  startDate: string;
  endDate: string;
}

export interface UpdateUserRequest {
  userName: string;
  email: string;
  phoneNumber: string;
  password: string | null;
  confirmPassword: string | null;
}

export interface UpdateWorksHourRequest {
  branchId: number;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  breakStartTime: string | null;
  breakEndTime: string | null;
}

export interface UserResponse {
  id: string;
  userName: string;
  email: string;
  phoneNumber: string | null;
  emailConfirmed: boolean;
  isActive: boolean;
  roles: string[];
}

export interface WeatherForecast {
  date?: string;
  temperatureC?: number;
  temperatureF?: number;
  summary?: string | null;
}

export interface WorksHourResponse {
  id: number;
  branchId: number;
  branchAddress: string;
  branchCity: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  breakStartTime: string | null;
  breakEndTime: string | null;
}
