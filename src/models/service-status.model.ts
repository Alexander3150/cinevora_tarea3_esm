export type ServiceName = "catalog" | "reviews" | "promotions";

export interface ServiceStatus {
  readonly status: "fulfilled" | "rejected";
  readonly durationMs: number;
  readonly message: string | null;
}

export type ServiceStatusMap = Readonly<Record<ServiceName, ServiceStatus>>;

