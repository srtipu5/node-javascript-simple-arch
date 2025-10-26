/**
 * AI Services Client - Communicates with the external AI/ML Services
 */

import axios from 'axios';

class AIServicesClient {
  constructor() {
    this.baseUrl = process.env.AI_SERVICES_URL || 'http://localhost:5001';
    this.timeout = parseInt(process.env.AI_SERVICES_TIMEOUT || '30000', 10);
  }

  async _makeRequest(method, endpoint, data = null) {
    try {
      const url = `${this.baseUrl}${endpoint}`;
      const config = {
        method,
        url,
        timeout: this.timeout,
        headers: { 'Content-Type': 'application/json' },
        ...(data ? { data } : {}),
      };

      const response = await axios(config);
      return response.data;
    } catch (error) {
      if (error.response) {
        console.error(`AI Services error: ${error.response.status} - ${error.response.data}`);
      } else {
        console.error(`Error communicating with AI services: ${error.message}`);
      }
      return null;
    }
  }

  /** Predict project fees using AI services */
  async predictFees(siteArea, gfa, height, lat, long, typologyFlags) {
    const data = {
      site_area: siteArea,
      gfa,
      height,
      lat,
      long,
      ...typologyFlags,
    };

    const result = await this._makeRequest('POST', '/api/predict-fees', data);
    return result?.predictions || null;
  }

  /** Generate project summary using AI services */
  async generateSummary(projectName, emails, attachments = [], parsedAttachments = []) {
    const data = {
      project_name: projectName,
      emails,
      attachments,
      parsed_attachments: parsedAttachments,
    };

    const result = await this._makeRequest('POST', '/api/summarize', data);
    return result?.summary || null;
  }

  /** Extract company name using AI services */
  async extractCompanyName(projectName, summary) {
    const data = { project_name: projectName, summary };
    const result = await this._makeRequest('POST', '/api/extract-company', data);
    return result?.extracted_info || null;
  }

  /** Extract project information using AI services */
  async extractProjectInfo(projectName, summary) {
    const data = { project_name: projectName, summary };
    const result = await this._makeRequest('POST', '/api/extract-project-info', data);
    return result?.extracted_info || null;
  }

  /** Generate tags using AI services */
  async generateTags(threadId, summary, projectName, emails = []) {
    const data = { thread_id: threadId, summary, project_name: projectName, emails };
    const result = await this._makeRequest('POST', '/api/generate-tags', data);
    return result?.tags || null;
  }

  /** Categorize project using AI services */
  async categorizeWithTags(
    threadId,
    clientName,
    tags,
    summary,
    projectName,
    availableProjects,
    existingClientProjects,
    clientProjectAssociations,
  ) {
    const data = {
      thread_id: threadId,
      client_name: clientName,
      tags,
      summary,
      project_name: projectName,
      available_projects: availableProjects,
      existing_client_projects: existingClientProjects,
      client_project_associations: clientProjectAssociations,
    };

    const result = await this._makeRequest('POST', '/api/categorize', data);
    return result?.assigned_project_id || null;
  }

  /** Parse document using AI services */
  async parseDocument(
    attachmentName,
    contentType,
    contentBytes = null,
    fileSize = 0,
    largeFile = false,
    emailId = null,
    attachmentId = null,
    accessToken = null,
  ) {
    const data = {
      attachment_name: attachmentName,
      content_type: contentType,
      file_size: fileSize,
      large_file: largeFile,
    };

    if (emailId && attachmentId && accessToken) {
      data.email_id = emailId;
      data.attachment_id = attachmentId;
      data.access_token = accessToken;
    } else if (contentBytes) {
      data.content_bytes = contentBytes;
    }

    return this._makeRequest('POST', '/api/parse-document', data);
  }

  /** Check if AI services are healthy */
  async healthCheck() {
    const result = await this._makeRequest('GET', '/health');
    return result?.status === 'healthy';
  }
}

// Global singleton instance
export const aiClient = new AIServicesClient();
