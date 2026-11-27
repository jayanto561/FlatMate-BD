// Frontend vocabulary from the PDF; not finalized API contracts.
export type UserRole = 'owner' | 'seeker' | 'sharer' | 'admin'
export type VerificationStatus =
  'pending' | 'verified' | 'rejected' | 'requiring_resubmission'
export type VerificationType = 'phone' | 'face' | 'identity_document'
export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn'
