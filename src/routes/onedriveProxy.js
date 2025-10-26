/**
 * OneDrive Proxy Routes - Proxies OneDrive operations to Microsoft Graph API
 */
import express from 'express';
import onedriveClient from '../services/oneDriveClient.js';

const router = express.Router();

/**
 * Helper to extract Bearer token from Authorization header
 */
function getAccessToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.split(' ')[1];
}

/**
 * List available folders
 */
router.get('/folders', async (req, res) => {
  try {
    const accessToken = getAccessToken(req);
    if (!accessToken)
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });

    const folders = await onedriveClient.listFolders(accessToken);
    res.json({ folders });
  } catch (err) {
    res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Create a folder
 */
router.post('/folders', async (req, res) => {
  try {
    const { folderName } = req.body;
    if (!folderName) return res.status(400).json({ error: 'Missing folderName in request body' });

    const accessToken = getAccessToken(req);
    if (!accessToken)
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });

    const folder = await onedriveClient.createFolder(accessToken, folderName);
    if (folder) res.json({ folder });
    else res.status(500).json({ error: 'Failed to create folder' });
  } catch (err) {
    res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Get or create folder by path
 */
router.get('/folder/all', async (req, res) => {
  try {
    const { folderPath } = req.params;
    const accessToken = getAccessToken(req);
    if (!accessToken)
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });

    const folder = await onedriveClient.getOrCreateFolder(accessToken, folderPath);
    if (folder) res.json({ folder });
    else res.status(500).json({ error: 'Failed to get or create folder' });
  } catch (err) {
    res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Save file
 */
router.post('/files', async (req, res) => {
  try {
    const { folderId, fileName, content } = req.body;
    if (!folderId || !fileName || content === undefined)
      return res
        .status(400)
        .json({ error: 'Missing required fields: folderId, fileName, content' });

    const accessToken = getAccessToken(req);
    if (!accessToken)
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });

    const finalContent = typeof content === 'object' ? JSON.stringify(content, null, 2) : content;

    const result = await onedriveClient.saveFile(accessToken, folderId, fileName, finalContent);
    if (result) res.json({ success: true, file: result });
    else res.status(500).json({ error: 'Failed to save file' });
  } catch (err) {
    res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Load file
 */
router.get('/files', async (req, res) => {
  try {
    const { folderId, fileName } = req.query;
    if (!folderId || !fileName)
      return res.status(400).json({ error: 'Missing folderId or fileName query parameters' });

    const accessToken = getAccessToken(req);
    if (!accessToken)
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });

    const content = await onedriveClient.loadFile(accessToken, folderId, fileName);
    if (content !== null) res.json({ content });
    else res.status(404).json({ content: null });
  } catch (err) {
    res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/* ========== Specific convenience endpoints ========== */

/**
 * Save/load projects
 */
router.post('/projects', async (req, res) => {
  try {
    const { projects, folderPath = 'PriceEstimator.ai' } = req.body;
    if (!projects) return res.status(400).json({ error: 'Missing projects in request body' });

    const accessToken = getAccessToken(req);
    if (!accessToken)
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });

    const folder = await onedriveClient.getOrCreateFolder(accessToken, folderPath);
    if (!folder) return res.status(500).json({ error: 'Failed to get or create folder' });

    const content = JSON.stringify(projects, null, 2);
    const result = await onedriveClient.saveFile(
      accessToken,
      folder.id,
      'priceestimator-projects.json',
      content,
    );

    result
      ? res.json({ success: true, file: result })
      : res.status(500).json({ error: 'Failed to save projects' });
  } catch (err) {
    res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

router.get('/projects', async (req, res) => {
  try {
    const folderPath = req.query.folderPath || 'PriceEstimator.ai';
    const accessToken = getAccessToken(req);
    if (!accessToken)
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });

    const folder = await onedriveClient.getOrCreateFolder(accessToken, folderPath);
    if (!folder) return res.status(500).json({ error: 'Failed to get or create folder' });

    const projects = await onedriveClient.loadFile(
      accessToken,
      folder.id,
      'priceestimator-projects.json',
    );

    res.json({ projects: projects || [] });
  } catch (err) {
    res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Save/load email threads
 */
router.post('/email-threads', async (req, res) => {
  try {
    const { threads, folderPath = 'PriceEstimator.ai' } = req.body;
    if (!threads) return res.status(400).json({ error: 'Missing threads in request body' });

    const accessToken = getAccessToken(req);
    if (!accessToken)
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });

    const folder = await onedriveClient.getOrCreateFolder(accessToken, folderPath);
    if (!folder) return res.status(500).json({ error: 'Failed to get or create folder' });

    const content = JSON.stringify(threads, null, 2);
    const result = await onedriveClient.saveFile(
      accessToken,
      folder.id,
      'priceestimator-email-threads.json',
      content,
    );

    result
      ? res.json({ success: true, file: result })
      : res.status(500).json({ error: 'Failed to save email threads' });
  } catch (err) {
    res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

router.get('/email-threads', async (req, res) => {
  try {
    const folderPath = req.query.folderPath || 'PriceEstimator.ai';
    const accessToken = getAccessToken(req);
    if (!accessToken)
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });

    const folder = await onedriveClient.getOrCreateFolder(accessToken, folderPath);
    if (!folder) return res.status(500).json({ error: 'Failed to get or create folder' });

    const threads = await onedriveClient.loadFile(
      accessToken,
      folder.id,
      'priceestimator-email-threads.json',
    );

    res.json({ threads: threads || [] });
  } catch (err) {
    res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

/**
 * Save/load user settings
 */
router.post('/user-settings', async (req, res) => {
  try {
    const { settings, folderPath = 'PriceEstimator.ai' } = req.body;
    if (!settings) return res.status(400).json({ error: 'Missing settings in request body' });

    const accessToken = getAccessToken(req);
    if (!accessToken)
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });

    const folder = await onedriveClient.getOrCreateFolder(accessToken, folderPath);
    if (!folder) return res.status(500).json({ error: 'Failed to get or create folder' });

    const content = JSON.stringify(settings, null, 2);
    const result = await onedriveClient.saveFile(
      accessToken,
      folder.id,
      'priceestimator-user-settings.json',
      content,
    );

    result
      ? res.json({ success: true, file: result })
      : res.status(500).json({ error: 'Failed to save user settings' });
  } catch (err) {
    res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

router.get('/user-settings', async (req, res) => {
  try {
    const folderPath = req.query.folderPath || 'PriceEstimator.ai';
    const accessToken = getAccessToken(req);
    if (!accessToken)
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });

    const folder = await onedriveClient.getOrCreateFolder(accessToken, folderPath);
    if (!folder) return res.status(500).json({ error: 'Failed to get or create folder' });

    const settings = await onedriveClient.loadFile(
      accessToken,
      folder.id,
      'priceestimator-user-settings.json',
    );

    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: `Internal server error: ${err.message}` });
  }
});

export default router;
