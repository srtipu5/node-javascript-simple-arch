# ===============================
# Dockerfile for Express.js App
# ===============================

# Use an official Node.js image
FROM node:22-alpine

# Set working directory
WORKDIR /usr/src/app

# Copy package files first (for better layer caching)
COPY package*.json ./

# Install dependencies
RUN npm install --omit=dev

# Copy rest of the source code
COPY . .

# Expose the app port
EXPOSE 5002

# Define environment
ENV NODE_ENV=production

# Start the app
CMD ["node", "src/server.js"]
