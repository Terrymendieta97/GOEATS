import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth";
import { authorize } from "../../middlewares/rbac";
import { Role } from "@prisma/client";

import {
  getEmailLogs,
  getEmailStats,
  sendTestEmail,
  retryEmail,
  retryAllFailed,
  saveEmailConfig,
  getIntegrationsConfig,
  saveEmailPlatformConfig,
  savePayphonePlatformConfig,
  testPlatformPayphone,
  listEmailTemplates,
  previewEmailTemplate,
} from "./notification.controller";

const router = Router();

// Todas las rutas de administración de correos e integraciones requieren SUPER_ADMIN
router.use(authMiddleware, authorize([Role.SUPER_ADMIN]));

router.get("/logs", getEmailLogs);
router.get("/stats", getEmailStats);
router.get("/integrations", getIntegrationsConfig);
router.put("/email-config", saveEmailPlatformConfig);
router.put("/payphone-config", savePayphonePlatformConfig);
router.post("/payphone-test", testPlatformPayphone);
router.get("/templates", listEmailTemplates);
router.post("/templates/preview", previewEmailTemplate);
router.post("/config", saveEmailConfig);
router.post("/test-email", sendTestEmail);
router.post("/retry-all", retryAllFailed);
router.post("/retry/:id", retryEmail);

export default router;
