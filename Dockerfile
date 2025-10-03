FROM node:16-alpine

# Create app directory
WORKDIR /app

# Install app dependencies
COPY package*.json ./
RUN npm install

# Copy client dependencies and build
COPY client/package*.json ./client/
RUN cd client && npm install
COPY client ./client/
RUN cd client && npm run build

# Copy app source
COPY . .

# Expose port
EXPOSE 8081

# Start the app
CMD ["node", "server.js"]