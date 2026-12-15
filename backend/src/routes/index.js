import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireJwtOrApiKey } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { authLimiter, aiScanLimiter } from '../middleware/rateLimiter.js';
import { registerSchema, loginSchema, profileUpdateSchema } from '../validators/authValidator.js';
import { createProjectSchema, updateProjectSchema } from '../validators/projectValidator.js';
import { createPolicySchema, updatePolicySchema } from '../validators/policyValidator.js';
import {
  guardInspectSchema,
  triageFindingSchema,
  createApiKeySchema,
} from '../validators/scanValidator.js';
import * as authController from '../controllers/authController.js';
import * as projectController from '../controllers/projectController.js';
import * as scanController from '../controllers/scanController.js';
import * as guardController from '../controllers/guardController.js';
import * as findingController from '../controllers/findingController.js';
import * as policyController from '../controllers/policyController.js';
import * as analyticsController from '../controllers/analyticsController.js';
import * as apiKeyController from '../controllers/apiKeyController.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024, // 2 MB limit
    files: 1,
  },
});

// Auth routes
router.post('/auth/register', authLimiter, validateBody(registerSchema), authController.register);
router.post('/auth/login', authLimiter, validateBody(loginSchema), authController.login);
router.get('/auth/me', requireAuth, authController.getMe);
router.patch('/auth/profile', requireAuth, validateBody(profileUpdateSchema), authController.updateProfile);

// Projects routes
router.get('/projects', requireAuth, projectController.listProjects);
router.post('/projects', requireAuth, validateBody(createProjectSchema), projectController.createProject);
router.patch('/projects/:id', requireAuth, validateBody(updateProjectSchema), projectController.updateProject);
router.delete('/projects/:id', requireAuth, projectController.deleteProject);

// Scans routes (supports JSON text or multipart file upload)
router.post('/scans', requireAuth, aiScanLimiter, upload.single('file'), scanController.runScan);
router.get('/scans', requireAuth, scanController.listScans);
router.get('/scans/:id', requireAuth, scanController.getScanById);

// AI Prompt Firewall route (JWT or x-api-key)
router.post(
  '/guard/inspect',
  requireJwtOrApiKey,
  aiScanLimiter,
  validateBody(guardInspectSchema),
  guardController.inspectPrompt
);

// Findings routes
router.get('/findings', requireAuth, findingController.listFindings);
router.patch('/findings/:id', requireAuth, validateBody(triageFindingSchema), findingController.updateFinding);

// Policies routes
router.get('/policies', requireAuth, policyController.listPolicies);
router.post('/policies', requireAuth, validateBody(createPolicySchema), policyController.createPolicy);
router.patch('/policies/:id', requireAuth, validateBody(updatePolicySchema), policyController.updatePolicy);
router.delete('/policies/:id', requireAuth, policyController.deletePolicy);

// Analytics, Lineage & Audit Logs
router.get('/analytics/overview', requireAuth, analyticsController.getOverview);
router.get('/analytics/lineage', requireAuth, analyticsController.getLineage);
router.get('/audit-logs', requireAuth, analyticsController.getAuditLogs);

// API Keys
router.get('/api-keys', requireAuth, apiKeyController.listApiKeys);
router.post('/api-keys', requireAuth, validateBody(createApiKeySchema), apiKeyController.createApiKey);
router.delete('/api-keys/:id', requireAuth, apiKeyController.revokeApiKey);

export default router;
