/**
 * OneDrive Client Service - Handles OneDrive operations for data storage
 */
import axios from 'axios';

class OneDriveClient {
  constructor() {
    this.graphBaseUrl = 'https://graph.microsoft.com/v1.0';
    this.timeout = 30000; // 30 seconds
  }

  /**
   * Make HTTP request to Microsoft Graph API
   */
  async _makeRequest(method, endpoint, accessToken, data = null, contentType = 'application/json') {
    try {
      const url = `${this.graphBaseUrl}${endpoint}`;
      const headers = {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': contentType,
      };

      const config = {
        method,
        url,
        headers,
        timeout: this.timeout,
      };

      if (method.toUpperCase() !== 'GET' && data) {
        if (contentType === 'application/json') config.data = data;
        else config.data = data; // text or binary data
      }

      const response = await axios(config);

      if ([200, 201].includes(response.status)) {
        return response.data || {};
      } else {
        console.error(`OneDrive API error: ${response.status} - ${response.statusText}`);
        return null;
      }
    } catch (error) {
      console.error(`Error communicating with OneDrive API: ${error.message}`);
      return null;
    }
  }

  /**
   * List available folders in OneDrive root
   */
  async listFolders(accessToken) {
    try {
      const result = await this._makeRequest(
        'GET',
        '/me/drive/root/children?$filter=folder ne null&$select=id,name,webUrl',
        accessToken,
      );
      return result?.value || [];
    } catch (error) {
      console.error(`Error listing folders: ${error.message}`);
      return [];
    }
  }

  /**
   * Create a new folder in OneDrive root
   */
  async createFolder(accessToken, folderName) {
    try {
      const data = {
        name: folderName,
        folder: {},
        '@microsoft.graph.conflictBehavior': 'rename',
      };
      return await this._makeRequest('POST', '/me/drive/root/children', accessToken, data);
    } catch (error) {
      console.error(`Error creating folder: ${error.message}`);
      return null;
    }
  }

  /**
   * Get existing folder or create it if it doesn't exist
   */
  async getOrCreateFolder(accessToken, folderPath) {
    try {
      // Try to get the existing folder
      const result = await this._makeRequest('GET', `/me/drive/root:/${folderPath}`, accessToken);
      if (result) return result;

      // Folder doesn't exist, create it
      return await this.createFolder(accessToken, folderPath);
    } catch (error) {
      console.error(`Error getting/creating folder: ${error.message}`);
      return null;
    }
  }

  /**
   * Save content to a file in the specified folder
   */
  async saveFile(accessToken, folderId, fileName, content) {
    try {
      return await this._makeRequest(
        'PUT',
        `/me/drive/items/${folderId}:/${fileName}:/content`,
        accessToken,
        content,
        'text/plain',
      );
    } catch (error) {
      console.error(`Error saving file: ${error.message}`);
      return null;
    }
  }

  /**
   * Load content from a file in the specified folder
   */
  async loadFile(accessToken, folderId, fileName) {
    try {
      // Get file metadata
      const fileInfo = await this._makeRequest(
        'GET',
        `/me/drive/items/${folderId}:/${fileName}`,
        accessToken,
      );

      if (!fileInfo || !fileInfo['@microsoft.graph.downloadUrl']) {
        return null;
      }

      // Download file content
      const downloadUrl = fileInfo['@microsoft.graph.downloadUrl'];
      const response = await axios.get(downloadUrl, { timeout: this.timeout });

      if (response.status === 200) {
        try {
          return JSON.parse(response.data);
        } catch {
          return response.data;
        }
      }

      return null;
    } catch (error) {
      console.error(`Error loading file: ${error.message}`);
      return null;
    }
  }
}

// Export a singleton instance
const onedriveClient = new OneDriveClient();
export default onedriveClient;
