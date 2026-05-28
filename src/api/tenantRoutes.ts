import { Router, Request, Response } from "express";
import { z } from "zod";
import { createTenant, getTenantById } from "../services/tenantService";
import { sendError, sendSuccess } from "./response";

interface TenantResponse {
  id: string;
  name: string;
  createdAt: string;
}

const createTenantSchema = z.object({
  name: z.string().min(1)
});

const tenantIdSchema = z.object({
  id: z.string().uuid()
});

function mapTenantResponse(tenant: {
  id: string;
  name: string;
  createdAt: Date;
}): TenantResponse {
  return {
    id: tenant.id,
    name: tenant.name,
    createdAt: tenant.createdAt.toISOString()
  };
}

export const tenantRouter = Router();

tenantRouter.post(
  "/tenant",
  async (req: Request, res: Response): Promise<void> => {
    const parsed = createTenantSchema.safeParse(req.body);

    if (!parsed.success) {
      sendError(res, 400, "Invalid request body", parsed.error.message);
      return;
    }

    try {
      const tenant = await createTenant(parsed.data.name);
      sendSuccess(res, 201, { tenant: mapTenantResponse(tenant) });
    } catch (err) {
      const details = err instanceof Error ? err.message : "Unknown error";
      sendError(res, 500, "Failed to create tenant", details);
    }
  }
);

tenantRouter.get(
  "/tenant/:id",
  async (req: Request, res: Response): Promise<void> => {
    const parsedParams = tenantIdSchema.safeParse(req.params);

    if (!parsedParams.success) {
      sendError(res, 400, "Invalid tenant id", parsedParams.error.message);
      return;
    }

    try {
      const tenant = await getTenantById(parsedParams.data.id);

      if (!tenant) {
        sendError(res, 404, "Tenant not found");
        return;
      }

      sendSuccess(res, 200, { tenant: mapTenantResponse(tenant) });
    } catch (err) {
      const details = err instanceof Error ? err.message : "Unknown error";
      sendError(res, 500, "Failed to fetch tenant", details);
    }
  }
);
