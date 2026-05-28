import { Router } from "express";
import { documentRouter } from "./documentRoutes";
import { healthRouter } from "./healthRoutes";
import { queryRouter } from "./queryRoutes";
import { tenantRouter } from "./tenantRoutes";

export const apiRouter = Router();

apiRouter.use(tenantRouter);
apiRouter.use(documentRouter);
apiRouter.use(queryRouter);
apiRouter.use(healthRouter);
