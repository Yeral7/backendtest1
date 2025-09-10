// Simple DTO for login; keeping it minimal (no validators) to avoid extra deps.
export class SignInDto {
  email: string;
  password: string;
}
