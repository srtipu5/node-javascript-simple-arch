/**
 * AI Services Proxy Routes - Proxies requests to the AI/ML Services
 * Falls back to local AI services if external services are unavailable
 */

import express from 'express';
import { aiClient } from '../services/aiClient.js';

const router = express.Router();

/**
 * Predict Fees
 */
router.post('/predict-fees', async (req, res) => {
  try {
    const data = req.body;

    if (!data) return res.status(400).json({ error: 'No data provided' });

    const siteArea = parseFloat(data.site_area || 0);
    const gfa = parseFloat(data.gfa || 0);
    const height = parseFloat(data.height || 0);
    const lat = parseFloat(data.lat || 0);
    const long = parseFloat(data.long || 0);

    const typologyFlags = {
      residential: parseInt(data.residential || 0),
      hospitality: parseInt(data.hospitality || 0),
      office: parseInt(data.office || 0),
    };

    if (siteArea <= 0 || gfa <= 0 || height <= 0)
      return res.status(400).json({
        error: 'Invalid parameters: site_area, gfa, and height must be positive',
      });

    const predictions = await aiClient.predictFees(siteArea, gfa, height, lat, long, typologyFlags);

    if (!predictions) return res.status(500).json({ error: 'Failed to generate predictions' });

    return res.json({
      predictions,
      parameters: { siteArea, gfa, height, lat, long, typologyFlags },
    });
  } catch (err) {
    return res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Generate Summary
 */
router.post('/generate-summary', async (req, res) => {
  try {
    const { project_name, emails, attachments, parsed_attachments } = req.body || {};

    if (!emails || !emails.length) return res.status(400).json({ error: 'No emails provided' });

    const summary = await aiClient.generateSummary(
      project_name,
      emails,
      attachments,
      parsed_attachments,
    );

    if (!summary) return res.status(500).json({ error: 'Failed to generate summary' });

    return res.json({ summary, project_name, email_count: emails.length });
  } catch (err) {
    return res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Extract Company Only
 */
router.post('/extract-company-only', async (req, res) => {
  try {
    const { project_name, summary } = req.body || {};

    if (!summary) return res.status(400).json({ error: 'No summary provided' });

    const extractedInfo = await aiClient.extractCompanyName(project_name, summary);

    if (!extractedInfo)
      return res.status(500).json({ error: 'Failed to extract company information' });

    return res.json({ extracted_info: extractedInfo, project_name });
  } catch (err) {
    return res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Extract Project Info
 */
router.post('/extract-project-info', async (req, res) => {
  try {
    const { project_name, summary } = req.body || {};

    if (!summary) return res.status(400).json({ error: 'No summary provided' });

    const extractedInfo = await aiClient.extractProjectInfo(project_name, summary);

    if (!extractedInfo)
      return res.status(500).json({ error: 'Failed to extract project information' });

    return res.json({ extracted_info: extractedInfo, project_name });
  } catch (err) {
    return res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Generate Tags
 */
router.post('/generate-tags', async (req, res) => {
  try {
    const { thread_id, summary, project_name, emails } = req.body || {};

    if (!thread_id) return res.status(400).json({ error: 'Thread ID is required' });

    const tags = await aiClient.generateTags(thread_id, summary, project_name, emails);

    if (!tags) return res.status(500).json({ error: 'Failed to generate tags' });

    return res.json({ tags, thread_id, project_name });
  } catch (err) {
    return res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Categorize with Tags
 */
router.post('/categorize-with-tags', async (req, res) => {
  try {
    const {
      thread_id,
      client_name,
      tags,
      summary,
      project_name,
      available_projects,
      existing_client_projects,
      client_project_associations,
    } = req.body || {};

    if (!thread_id || !available_projects?.length)
      return res.status(400).json({ error: 'Thread ID and available projects are required' });

    const assignedProjectId = await aiClient.categorizeWithTags(
      thread_id,
      client_name,
      tags,
      summary,
      project_name,
      available_projects,
      existing_client_projects,
      client_project_associations,
    );

    if (!assignedProjectId) return res.status(500).json({ error: 'Failed to categorize project' });

    return res.json({
      assigned_project_id: assignedProjectId,
      thread_id,
      client_name,
      tags_used: tags,
      existing_client_projects,
    });
  } catch (err) {
    return res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Parse Attachment
 */
router.options('/parse-attachment', (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  res.header('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.header('Access-Control-Max-Age', '86400');
  return res.sendStatus(204);
});

router.post('/parse-attachment', async (req, res) => {
  try {
    const {
      attachment_name,
      content_type,
      content_bytes,
      file_size,
      large_file,
      email_id,
      attachment_id,
      access_token,
    } = req.body || {};

    const result = await aiClient.parseDocument(
      attachment_name,
      content_type,
      content_bytes,
      file_size,
      large_file,
      email_id,
      attachment_id,
      access_token,
    );

    if (!result) return res.status(500).json({ error: 'Failed to parse document' });

    res.header('Access-Control-Allow-Origin', '*');
    return res.json(result);
  } catch (err) {
    res.header('Access-Control-Allow-Origin', '*');
    return res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * AI Health Check
 */
router.get('/ai-health', async (req, res) => {
  try {
    const isHealthy = await aiClient.healthCheck();

    return res.json({
      ai_services_healthy: isHealthy,
      ai_services_url: aiClient.baseUrl,
    });
  } catch (err) {
    return res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

export default router;
